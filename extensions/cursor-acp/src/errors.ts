export class CursorAgentNotFoundError extends Error {
  code = 'cursor_agent_not_found';
  statusCode = 503;

  constructor(message = 'cursor-agent 未找到，请确认已安装并在 PATH 中') {
    super(message);
    this.name = 'CursorAgentNotFoundError';
  }
}

export class CursorNotAuthenticatedError extends Error {
  code = 'cursor_not_authenticated';
  statusCode = 401;

  constructor(message = 'Cursor 未认证，请先执行 `cursor-agent login`') {
    super(message);
    this.name = 'CursorNotAuthenticatedError';
  }
}

export class CursorAgentFailedError extends Error {
  code = 'cursor_agent_failed';
  statusCode = 502;
  exitCode?: number;

  constructor(message = 'cursor-agent 进程异常退出', exitCode?: number) {
    super(message + (exitCode !== undefined ? ` (exit code: ${exitCode})` : ''));
    this.name = 'CursorAgentFailedError';
    this.exitCode = exitCode;
  }
}

export class PortConflictError extends Error {
  code = 'port_conflict';
  statusCode = 500;
  portRange: [number, number];

  constructor(portRange: [number, number]) {
    super(`端口冲突：${portRange[0]}–${portRange[1]} 全部被占用`);
    this.name = 'PortConflictError';
    this.portRange = portRange;
  }
}

export class ValidationError extends Error {
  code = 'validation_error';
  statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function toOpenAIError(error: Error): { statusCode: number; body: object } {
  if (error instanceof CursorAgentNotFoundError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: {
          message: error.message,
          type: 'dependency_error',
          code: error.code
        }
      }
    };
  }
  if (error instanceof CursorNotAuthenticatedError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: {
          message: error.message,
          type: 'auth_error',
          code: error.code
        }
      }
    };
  }
  if (error instanceof CursorAgentFailedError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: {
          message: error.message,
          type: 'proxy_error',
          code: error.code
        }
      }
    };
  }
  if (error instanceof ValidationError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: {
          message: error.message,
          type: 'invalid_request_error',
          code: error.code
        }
      }
    };
  }
  if (error instanceof PortConflictError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: {
          message: error.message,
          type: 'server_error',
          code: error.code
        }
      }
    };
  }
  return {
    statusCode: 500,
    body: {
      error: {
        message: error.message || '内部服务器错误',
        type: 'server_error',
        code: 'internal_error'
      }
    }
  };
}
