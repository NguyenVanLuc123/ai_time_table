import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import axios from 'axios';

interface PistonRunResponse {
  run: {
    stdout: string;
    stderr: string;
    code: number;
    signal: string | null;
  };
}

@Injectable()
export class ApiPistonService {
  private readonly apiUrl = 'https://emkc.org/api/v2/piston/execute';

  async runCode(
    language: string,
    code: string,
  ): Promise<{ status: boolean; output?: string; error?: string }> {
    try {
      const response = await axios.post<PistonRunResponse>(
        this.apiUrl,
        {
          language,
          version: '*',
          files: [{ name: 'main.txt', content: code }],
        },
        { timeout: 20000 },
      );

      const run = response.data.run;

      if (run.code !== 0) {
        console.log(run.stderr);
        throw new HttpException(
          {
            status: false,
            error: run.stderr || 'Request TimeOut',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      return {
        status: true,
        output: run.stdout,
      };
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        {
          status: false,
          error: 'ngôn ngữ không tồn tại hoặc sai syntax',
        },
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
