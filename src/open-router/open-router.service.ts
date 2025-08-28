import {
  GeminiResponse,
  OpenRouterMessage,
  OpenRouterResponse,
} from '@/interface';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError } from 'axios';

@Injectable()
export class OpenRouterService {
  constructor(private configService: ConfigService) {}

  async generateMessage(
    messages: { author: string; content: string }[],
  ): Promise<string> {
    const contents = messages.map((msg) => ({
      role: msg.author,
      parts: [{ text: msg.content }],
    }));
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${this.configService.get('Gemmi_API_key')}`;

    try {
      const response = await axios.post<GeminiResponse>(
        url,
        {
          contents,
          generationConfig: {
            maxOutputTokens: 8192,
            temperature: 0.7,
            topP: 1,
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 90000,
        },
      );

      //  ✅ In log đúng dạng để debug nếu cần

      const parts = response.data?.candidates?.[0]?.content?.parts;
      const text = parts && parts.length > 0 ? parts[0].text : '';
      return typeof text === 'string' ? text.trim() : '';
    } catch (error: unknown) {
      const axiosError = error as AxiosError;
      console.error(
        'Gemini API Error:',
        axiosError.response?.data || axiosError.message,
      );
      throw new Error('Failed to fetch from Gemini API');
    }
  }

  async callOpenRouter(messages: OpenRouterMessage[]): Promise<string> {
    try {
      const response = await fetch(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.configService.get('OPEN_ROUTER_API_KEY')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'openai/gpt-4o',
            messages,
          }),
        },
      );

      const data: unknown = await response.json();

      // Type guard check
      if (
        typeof data === 'object' &&
        data !== null &&
        'choices' in data &&
        Array.isArray((data as OpenRouterResponse).choices)
      ) {
        return (data as OpenRouterResponse).choices[0]?.message?.content ?? '';
      }

      throw new Error('Invalid response format from OpenRouter API');
    } catch (error: unknown) {
      const axiosError = error as AxiosError;
      console.error(
        'OpenRouter API error:',
        axiosError.response?.data || axiosError.message,
      );
      throw new Error('Failed to fetch from OpenRouter API');
    }
  }

  async generateAnswers(
    messages: { author: string; content: string }[],
  ): Promise<GeminiResponse> {
    const contents = messages.map((msg) => ({
      role: msg.author,
      parts: [{ text: msg.content }],
    }));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${this.configService.get('Gemmi_API_key_search_answers')}`;

    try {
      const response = await axios.post<GeminiResponse>(
        url,
        {
          contents,
          generationConfig: {
            maxOutputTokens: 8192,
            temperature: 0.7,
            topP: 1,
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 120000,
        },
      );

      return response.data;
    } catch (error: unknown) {
      const axiosError = error as AxiosError;
      console.error(
        'Gemini API Error:',
        axiosError.response?.data || axiosError.message,
      );
      throw new Error('Failed to fetch from Gemini API');
    }
  }
}
