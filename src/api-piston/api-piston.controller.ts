import { MyjwtGuard } from '../auth/guard';
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiPistonService } from './api-piston.service';
import { CodeDTO } from './dto';
@ApiTags('api-piston_RunCode')
@ApiBearerAuth()
@UseGuards(MyjwtGuard)
@Controller('api-piston')
export class ApiPistonController {
  constructor(private apiPistonService: ApiPistonService) {}
  @Post('code_edit')
  @ApiOperation({ summary: 'API run code !' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        language: { type: 'string', example: 'java' },
        code: {
          type: 'string',
          example: `class Solution {
                public int findSmallestPrime(int[] arr) {
                    int minPrime = Integer.MAX_VALUE;
                    for (int num : arr) {
                        if (num > 1 && isPrime(num) && num < minPrime) {
                            minPrime = num;
                        }
                    }
                    return (minPrime == Integer.MAX_VALUE) ? -1 : minPrime;
                }

                private boolean isPrime(int n) {
                    for (int i = 2; i <= Math.sqrt(n); i++) {
                        if (n % i == 0) {
                            return false;
                        }
                    }
                    return true;
                }

                public static void main(String[] args) {
                    Solution solution = new Solution();
                    int[] arr1 = {4, 6, 15, 35};
                    int[] arr2 = {4, 6, 7, 15, 35};
                    int[] arr3 = {2, 4, 6, 8, 10};

                    System.out.println(solution.findSmallestPrime(arr1));
                    System.out.println(solution.findSmallestPrime(arr2));
                    System.out.println(solution.findSmallestPrime(arr3));
                }
            }`,
        },
      },
      required: ['language', 'code'],
    },
    description: 'Thông tin ngôn ngữ và code',
  })
  @ApiResponse({
    status: 201,
    description: 'Run code thành công',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        output: { type: 'string', example: 'Hello World\n' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Code chạy lỗi hoặc lỗi đầu vào',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        error: { type: 'string', example: 'Lỗi khi chạy code' },
      },
    },
  })
  async codeEditor(@Body() body: CodeDTO) {
    console.log(body);
    const { language, code } = body;
    return this.apiPistonService.runCode(language, code);
  }
}
