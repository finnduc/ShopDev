
//set session
const setSessionSignup = (dataSignup , req, res) => {
    try {
        req.session = {
            firstName : dataSignup.firstName,
            lastName : dataSignup.lastName,
            userName : dataSignup.userName,
            email : dataSignup.email,
            password : dataSignup.password,
            isConfirmation : dataSignup.isConfirmation,
            role : dataSignup.role
        }

        req.session.save(err => {
            if (err) {
                return res.status(500).json({ status: 'error', message: 'Failed to save session' });
            }
            return res.status(200).json({ status: 'success', session: 'set session success' });
        });
        
    } catch (error) {
        console.log(error);
        return res.status(500).json({ status: 'error', message: 'Internal Server Error' });
    }
};

//get session
const getSessionSignup = (req, res) => {
    if (req.session.firstName) {
        return res.status(200).json({ status: 'success', session: req.session });
    }
    return res.status(200).json({ status: 'error', session: 'No session' });
};

//destroy session
const destroySession = async (req, res) => {
    //destroy session
    req.session.destroy(function(err) {
        return res.status(200).json({status: 'success', session: 'cannot access session here'})
    })
};

module.exports = {
    setSessionSignup,
    getSessionSignup,
    destroySession
};