const statusCode = {
    BAD_REQUEST : 400,
    UNAUTHORIZED : 401,
    FORBIDDEN : 403,
    NOT_FOUND : 404,
    CONFLICT : 409,
    INTERNAL_SERVER : 500,
};

const reasionStatusCode = {
    BAD_REQUEST : 'Bad request',
    UNAUTHORIZED : 'Unauthorized',
    FORBIDDEN : 'Forbidden',
    NOT_FOUND : 'Not found',
    CONFLICT : 'Conflict error',
    INTERNAL_SERVER : 'Internal server error',
};

class ErrorResponse extends Error {
    constructor(message, status) {
        super(message);
        this.status = status;
    }
};

class ConflictRequestError extends ErrorResponse {
    constructor(message = reasionStatusCode.CONFLICT , statusCode = statusCode.CONFLICT ) {
        super(message, statusCode);
    }
};

class ForbiddenRequestError extends ErrorResponse {
    constructor(message = reasionStatusCode.FORBIDDEN , statusCode = statusCode.FORBIDDEN ) {
        super(message, statusCode);
    }
};

class NotFoundRequestError extends ErrorResponse {
    constructor(message = reasionStatusCode.NOT_FOUND , statusCode = statusCode.NOT_FOUND ) {
        super(message, statusCode);
    }
};

class InternalServerError extends ErrorResponse {
    constructor(message = reasionStatusCode.INTERNAL_SERVER , statusCode = statusCode.INTERNAL_SERVER ) {
        super(message, statusCode);
    }
};

class BadRequestError extends ErrorResponse {
    constructor(message = reasionStatusCode.BAD_REQUEST , statusCode = statusCode.BAD_REQUEST ) {
        super(message, statusCode);
    }
};

class UnauthorizedRequestError extends ErrorResponse {
    constructor(message = reasionStatusCode.UNAUTHORIZED , statusCode = statusCode.UNAUTHORIZED ) {
        super(message, statusCode);
    }
};

module.exports = {
    ConflictRequestError,
    ForbiddenRequestError,
    NotFoundRequestError,
    InternalServerError,
    BadRequestError,
    UnauthorizedRequestError
};