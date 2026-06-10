const loggerMiddleware = (req, res, next) => {
    const startTime = Date.now();
    const timestamp = new Date().toISOString();

    // Jab response complete ho jaye, tab log print hoga
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const status = res.statusCode;
        
        // Status code ke hisab se emoji/tag assign karna (Visual formatting)
        let logStatus = `[INFO]`;
        if (status >= 400) logStatus = `[WARN]`;
        if (status >= 500) logStatus = `[ERROR]`;

        console.log(`${logStatus} ${timestamp} | ${req.method} ${req.originalUrl} - Status: ${status} (${duration}ms)`);
    });

    next();
};

module.exports = loggerMiddleware;