export interface GeminiResponse {
  candidates?: {
    content?: {
      parts?: {
        text: string;
      }[];
    };
  }[];
}

export interface OpenRouterMessage {
  role: string;
  content: string;
}

export interface OpenRouterResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}
