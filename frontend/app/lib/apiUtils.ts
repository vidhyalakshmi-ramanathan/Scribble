let unauthorizedHandler: (() => void) | null = null;
let isHandlingUnauthorized = false;

export function setUnauthorizedHandler(
    handler: (() => void) | null
) {
    unauthorizedHandler = handler;

    if (handler === null) {
        isHandlingUnauthorized = false;
    }
}

export function handleUnauthorized() {
    if (isHandlingUnauthorized || !unauthorizedHandler) return;
    
    isHandlingUnauthorized = true;
    unauthorizedHandler();
}

export class ApiError extends Error {
    constructor(
        message: string,
        public status: number
    ) {
        super(message);
        this.name = "ApiError";
    }
}
