import jwt from 'jsonwebtoken';

const TokenManager = {
    generateAccessToken: (payload, timeoutMinutes = 15) => {
        const validMinutes = Math.max(1, Math.floor(Number(timeoutMinutes) || 15));
        return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, { expiresIn: `${validMinutes}m` });
    },
    verifyAccessToken: (token) => jwt.verify(token, process.env.JWT_ACCESS_SECRET)
}

export default TokenManager