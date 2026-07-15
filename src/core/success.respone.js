const statusCode = {
    OK : 200,
    CREATED : 201,
};

const reasionStatusCode = {
    OK : 'Success!',
    CREATED : 'CreaTed!',
};
class SuccessResponse {
    constructor({message, status = statusCode.OK, reasonStatus = reasionStatusCode.OK, metadata = {}}) {
        this.message = !message ? reasonStatus : message;
        this.status = status || 200;
        this.metadata = metadata;
    }

    send (res, headers = {}) {
        return res.status(this.status).json(this);
    }
}

class OK extends SuccessResponse {
    constructor({message, metadata}) {
        super({message, metadata});
    }
}

class CREATED extends SuccessResponse {
    constructor({message, status = statusCode.CREATED, reasionStatus = reasionStatusCode.CREATED , metadata}) {
        super({message, status, metadata});
    }
}

module.exports = {
    OK,
    CREATED,
    
};