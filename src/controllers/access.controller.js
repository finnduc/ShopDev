const express = require('express');
const bcrypt = require('bcrypt');
const User = require('../services/access.service');
const session = require('express-session');
const creatCodeVerify = require('../utils/creatCodeVerify');
const sendEmail = require('../helpers/send.codeVerify');
const { set } = require('mongoose');
const promise = require('promise');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const token = require('../utils/createToken');
const keyTokenService = require('../services/keyToken.service');
const { creatTokenPair } = require('../auth/authUtils');
const  logData  = require('../utils/logData');
const { InternalServerError, BadRequestError, ForbiddenRequestError } = require('../core/error.respone');
const { CREATED, OK } = require('../core/success.respone');
const { getCache, setCache, delCache } = require('../helpers/cache');

const roleShop = ['user', 'admin' , 'shop'];

const OTP_TTL_SECONDS = 300; // 5 minutes
const otpCacheKey = (userName) => `otp:${userName}`;

class AccessController {
    signUp = async (req, res, next) => {
            const { userName , email, password, role } = req.body;

            if(!userName || !email || !password) {
                throw new BadRequestError('Missing required fields', 400);
            }

            const existEmail = await User.getByEmail(email);
            if(existEmail) {
                throw new BadRequestError('Email already exists' , 400);
            }

            const existUserName = await User.getByUserName(userName);
            if(existUserName) {
                throw new BadRequestError('UserName already exists' , 400);
            }

            const hashPassword = await bcrypt.hash(password, 10);

            const dataSignup = ({
                firstName : "admin",
                lastName : "admin",
                userName : userName,
                email: email.toLowerCase(),
                password: hashPassword,
                isConfirmation : false,
                role : role || 'user' // 'admin' is validated out at the request-validation layer, never trusted from the client here
            });


            const user = await User.createUser(dataSignup);

            // each signup gets its own OTP, stored server-side with a TTL - never a shared/static code
            const codeVerify = creatCodeVerify(6);
            await setCache(otpCacheKey(userName), codeVerify, OTP_TTL_SECONDS);

            // send email
            sendEmail({ email, userName, codeVerify }).catch((err) => {
                console.error('Failed to send verification email:', err.message);
            });

            // delete user after 120s if user not verify

            const deleUser = async (email) => {
                const timer = setTimeout( async () => {
                    const isConfirmed = await User.getConfirmation(email);
                    if(!isConfirmed) {
                        await User.deleteUser(email);
                        console.log('Delete user because user do not verify');
                    }else {
                        console.log("User signup success!")
                    }
                }, 120000);
                timer.unref();
                // await User.deleteUser(email);
            }

            deleUser(email);

            // return res.status(201).json({
            //     message: 'Signup success!',
            //     data: dataSignup
            // });
            return new CREATED({
                message: 'Signup success!',
                status: 201,
                metadata: dataSignup
            }).send(res);
    };
    
    verify = async (req, res) => {
        try {
            const confirmationToken = req.params.confirmationToken;
            const userName = confirmationToken;

            const codeVerifyUser = req.body.codeVerify;
            if(!codeVerifyUser) {
                return res.status(400).json({ error: 'Missing required fields' });
            }
            if(codeVerifyUser.length !== 6) {
                return res.status(400).json({ error: 'Missing required fields' });
            }

            const storedCode = await getCache(otpCacheKey(userName));
            if(!storedCode) {
                return res.status(400).json({ message: 'Verification code expired or not found, please sign up again' });
            }

            if(codeVerifyUser.toString() === storedCode.toString()) {
                await User.updateConfirmation(confirmationToken);
                await delCache(otpCacheKey(userName));
                return res.status(200).json({ message: 'Verify success' });
            }
            else {
                return res.status(400).json( { message : "Verify not true!"} )
            }

        } catch (err) {
            console.log(err);
            // res.status(500).json({ error: 'Internal server error' });
            // next(err);
        }
    };

    login = async (req, res, next) => {
        try {
            const refreshToken = null ;
            const { userNameOrEmail , password } = req.body;

            if(!userNameOrEmail || !password ) {
                return res.status(400).json({
                    error: 'All fields are required'
                });
            }
    
            let regexEmail = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
            const data = regexEmail.test(userNameOrEmail)
                ? { email: userNameOrEmail, userName: null }
                : { userName: userNameOrEmail, email: null };
    
            
            // const valueConfimation = await User.getConfirmationByData(data);
            // if( valueConfimation[0].confirmationCode === 0 ) {
            //     return res.status(400).json({
            //         error: 'User not found'
            //     });
            // }
            
            const user = await User.getUser(data);
            if(!user) {
                return res.status(400).json({
                    error: 'User not found'
                });
            }

            const existPassword = await User.getPassword(data);
            const passwords1 = req.body.password;
            const comparePassword = await bcrypt.compare( passwords1 , existPassword);

            if(user && ( comparePassword === true)) {
                const { privateKey , publicKey } = crypto.generateKeyPairSync('rsa', {
                    modulusLength: 4096,
                    publicKeyEncoding: {
                        type: 'pkcs1',
                        format: 'pem'
                    },
                    privateKeyEncoding: {
                        type: 'pkcs1',
                        format: 'pem'
                    }
                });

                const tokens = await creatTokenPair({user : user.userName , role : user.role } , publicKey , privateKey);

                await keyTokenService.createKeyToken({
                    user: user.userName,
                    refreshToken: tokens.refreshToken,
                    publicKey,
                    privateKey
                });

                return res.status(200).json({
                    message: 'User logged in successfully',
                    user,
                    tokens
                });

            }
            else if(user && ( comparePassword === false)) {
                return res.status(400).json({
                    error: 'Password is incorrect'
                });
            }
            res.status(200).json({
                message: 'User logged in successfully',
                user
            });
        } catch (err) {
            next(err);
        }
    };

    logout = async (req, res, next) => {
        try {
            const userName = req.keyStore.user;

            await keyTokenService.removeKeyByUserName(userName);

            return res.status(200).json({
                message: req.keyStore.user + " logout success!",
            });
        } catch (error) {
            next(error);
        }
    }

    finn = async (req, res, next) => {
        try {
            return res.status(200).json({
                message: req.keyStore.user,
            });
        } catch (error) {
            next(error);
        }
    }

    // admin-only, EXCEPT: if no admin exists yet, any authenticated user may promote
    // (including themselves) - this bootstraps the very first admin account.
    updateUserRole = async (req, res, next) => {
        const adminCount = await User.countByRole('admin');
        const isBootstrap = adminCount === 0;

        if(!isBootstrap && req.role !== 'admin') {
            throw new ForbiddenRequestError('Only an admin can change roles', 403);
        }

        const updated = await User.updateRole(req.params.userName, req.body.role);
        if(!updated) {
            throw new BadRequestError('User not found', 400);
        }

        // force the affected user to log in again so the new role takes effect immediately
        await keyTokenService.removeKeyByUserName(req.params.userName);

        return new OK({
            message: 'Role updated success',
            metadata: updated
        }).send(res);
    }

};

module.exports = new AccessController();
