const {google} = require('googleapis');
const OAuth2 = google.auth.OAuth2;
const nodemailer = require('nodemailer');
const express = require('express');
const { BadRequestError } = require('../core/error.respone');
const app = express();

const CLIENT_ID = process.env.OAUTH_CLIENT_ID;
const CLIENT_SECRET = process.env.OAUTH_CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI;
const REFRESH_TOKEN = process.env.OAUTH_REFRESH_TOKEN;
const EMAIL = process.env.GMAIL_EMAIL;

const sendEmail = async ({ email, userName, codeVerify }) => {
    const oauth2Client = new google.auth.OAuth2(
        CLIENT_ID,
        CLIENT_SECRET,
        REDIRECT_URI,
    );

    oauth2Client.setCredentials({
        refresh_token : REFRESH_TOKEN
    });

    const accessToken = await new Promise((resolve , reject) => {
        oauth2Client.getAccessToken((err, token) => {
            if(err) return reject(err);
            resolve(token);
        });
    });

    const transport = nodemailer.createTransport({
        service : "GMAIL",
        auth : {
            type: "OAuth2",
            user : EMAIL,
            clientId: CLIENT_ID,
            clientSecret: CLIENT_SECRET,
            refreshToken: REFRESH_TOKEN,
            accessToken : accessToken,
        }
    });

    const mailOptions = {
        from: EMAIL,
        to: email,
        subject: "Welcome to SHOPDEV",
        html: `
        <h1>Hello ${userName}</h1>
        <p>Thanks for signing up for SHOPDEV. We're excited to have you on board.</p>
        <p><b>YOUR CONFIRMATION CODE IS ${codeVerify}</b></p>
        `
    };

    await transport.sendMail(mailOptions, function (err , info ) {
        if(err) {
            console.error('Send OTP failed!', err.message);
        }else {
            console.log("Send email success! " + info.response )
        }
    });
};


module.exports = sendEmail;