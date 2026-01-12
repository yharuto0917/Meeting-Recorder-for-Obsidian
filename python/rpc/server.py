"""
JSON-RPC Server
Handles communication with TypeScript frontend
"""

import sys
import json
import traceback
from typing import Any, Callable, Dict, Optional
from dataclasses import dataclass


@dataclass
class RPCRequest:
    jsonrpc: str
    id: int
    method: str
    params: Any


@dataclass
class RPCResponse:
    jsonrpc: str = "2.0"
    id: Optional[int] = None
    result: Optional[Any] = None
    error: Optional[Dict[str, Any]] = None


class RPCError(Exception):
    def __init__(self, code: int, message: str, data: Any = None):
        self.code = code
        self.message = message
        self.data = data
        super().__init__(message)


class RPCErrorCode:
    PARSE_ERROR = -32700
    INVALID_REQUEST = -32600
    METHOD_NOT_FOUND = -32601
    INVALID_PARAMS = -32602
    INTERNAL_ERROR = -32603

    # Custom error codes
    MODEL_LOAD_ERROR = -32001
    TRANSCRIPTION_ERROR = -32002
    DIARIZATION_ERROR = -32003
    SUMMARIZATION_ERROR = -32004
    FILE_NOT_FOUND = -32005
    API_KEY_ERROR = -32006
    NETWORK_ERROR = -32007


class RPCServer:
    def __init__(self):
        self.methods: Dict[str, Callable] = {}

    def register_method(self, name: str, handler: Callable):
        """Register RPC method handler"""
        self.methods[name] = handler

    def send_notification(self, method: str, params: Any):
        """Send notification to client (no response expected)"""
        notification = {
            "jsonrpc": "2.0",
            "method": method,
            "params": params
        }
        self._write_response(notification)

    def send_progress(self, step: str, progress: float, message: str):
        """Send progress notification"""
        self.send_notification("progress", {
            "step": step,
            "progress": progress,
            "message": message
        })

    def handle_request(self, request_data: Dict[str, Any]) -> RPCResponse:
        """Handle incoming RPC request"""
        try:
            # Validate request
            if not isinstance(request_data, dict):
                raise RPCError(
                    RPCErrorCode.INVALID_REQUEST,
                    "Request must be a JSON object"
                )

            if request_data.get("jsonrpc") != "2.0":
                raise RPCError(
                    RPCErrorCode.INVALID_REQUEST,
                    "Invalid JSON-RPC version"
                )

            method = request_data.get("method")
            if not method or not isinstance(method, str):
                raise RPCError(
                    RPCErrorCode.INVALID_REQUEST,
                    "Method must be a string"
                )

            # Get method handler
            handler = self.methods.get(method)
            if not handler:
                raise RPCError(
                    RPCErrorCode.METHOD_NOT_FOUND,
                    f"Method not found: {method}"
                )

            # Call handler
            params = request_data.get("params", {})
            result = handler(params)

            return RPCResponse(
                id=request_data.get("id"),
                result=result
            )

        except RPCError as e:
            return RPCResponse(
                id=request_data.get("id"),
                error={
                    "code": e.code,
                    "message": e.message,
                    "data": e.data
                }
            )
        except Exception as e:
            return RPCResponse(
                id=request_data.get("id"),
                error={
                    "code": RPCErrorCode.INTERNAL_ERROR,
                    "message": str(e),
                    "data": traceback.format_exc()
                }
            )

    def run(self):
        """Run RPC server (stdin/stdout)"""
        sys.stderr.write("RPC Server started\n")
        sys.stderr.flush()

        try:
            for line in sys.stdin:
                line = line.strip()
                if not line:
                    continue

                try:
                    request_data = json.loads(line)
                    response = self.handle_request(request_data)
                    self._write_response(response)

                except json.JSONDecodeError as e:
                    error_response = RPCResponse(
                        error={
                            "code": RPCErrorCode.PARSE_ERROR,
                            "message": f"Parse error: {str(e)}"
                        }
                    )
                    self._write_response(error_response)

        except KeyboardInterrupt:
            sys.stderr.write("RPC Server interrupted\n")
        except Exception as e:
            sys.stderr.write(f"RPC Server error: {e}\n")
            sys.stderr.write(traceback.format_exc())
        finally:
            sys.stderr.write("RPC Server stopped\n")
            sys.stderr.flush()

    def _write_response(self, response: Any):
        """Write response to stdout"""
        if isinstance(response, RPCResponse):
            response_dict = {
                "jsonrpc": response.jsonrpc,
            }
            if response.id is not None:
                response_dict["id"] = response.id
            if response.result is not None:
                response_dict["result"] = response.result
            if response.error is not None:
                response_dict["error"] = response.error
            response = response_dict

        json_str = json.dumps(response)
        sys.stdout.write(json_str + "\n")
        sys.stdout.flush()
