// Route-level RBAC gate. Must run after `authentication` (which sets req.role).
const requireRole = (...allowedRoles) => (req, res, next) => {
    if (!req.role || !allowedRoles.includes(req.role)) {
        return res.status(403).json({
            message: 'Forbidden: insufficient role'
        });
    }
    return next();
};

const isAdmin = (req) => req.role === 'admin';

module.exports = {
    requireRole,
    isAdmin
};
