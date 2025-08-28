import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import * as pactum from 'pactum';
const PORT = 3002;
describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let prismaService: PrismaService;
  beforeAll(async () => {
    const appModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = appModule.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();
    await app.listen(PORT);
    prismaService = app.get(PrismaService);
    prismaService.cleanDatabase();
    pactum.request.setBaseUrl(`http://localhost:${PORT}`);
  });
  describe('Post auth/login', () => {
    it('should Login', () => {
      return pactum
        .spec()
        .post('/auth/test/login')
        .withBody({
          google_id: '108819734022508837132',
        })
        .expectStatus(201)
        .stores('accessToken', 'data.access_token');
    });

    it('should fail if  lost login', () => {
      return pactum
        .spec()
        .post('/auth/test/login')
        .withBody({
          google_id: '108819734022508837133',
        })
        .expectStatus(403);
    });
  });

  describe('chat', () => {
    it('should create chatResponse then delete it by table_number', async () => {
      // Bước 1: Tạo chatResponse
      await pactum
        .spec()
        .withRequestTimeout(90000)
        .post('/chat/api_time_table')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .withMultiPartFormData({
          message: 'Tôi muốn học NestJS trong 1 tuần và học 2 buổi ',
          table_number: 1, // 👈 tạo bảng số 1
        })
        .expectStatus(201);

      // Bước 2: Xóa chatResponse với table_number = 1
      await pactum
        .spec()
        .delete('/chat/delete_chat_response/1') // 👈 xóa bảng số 1
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(200);
    }, 100000);
    it('should render timetable without file', async () => {
      await pactum
        .spec()
        .withRequestTimeout(90000)
        .post('/chat/api_time_table')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}', // nếu có xác thực
        })
        .withMultiPartFormData({
          message: 'Tôi muốn học JavaScript trong 1 tuần',
          table_number: 1,
        })
        .inspect()
        .expectStatus(201);
    }, 100000);
    it('should return chat all message ', async () => {
      await pactum
        .spec()
        .get('/chat/chat_messager/1')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(200);
    });

    it('should return chat all timeTable ', async () => {
      await pactum
        .spec()
        .get('/chat/chat_time_table/1')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(200);
    });

    it('should return code solution ', async () => {
      await pactum
        .spec()
        .withRequestTimeout(10000)
        .post('/chat/get_Solution')
        .withBody({
          language: 'java',
          question: 'viết trường trình tim số lớn nhất trong mảng ',
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(201);
    }, 10000);

    it('should return code solution error with user`s question ', async () => {
      await pactum
        .spec()
        .withRequestTimeout(10000)
        .post('/chat/get_Solution')
        .withBody({
          language: 'java',
          question: 'viết đoạn văn  ',
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(400);
    }, 10000);

    it('should checkAnswers', async () => {
      await pactum
        .spec()
        .withRequestTimeout(10000)
        .post('/chat/check_answers')
        .withBody({
          language: 'java',
          question:
            'Viết một hàm trong Java để sắp xếp một mảng số nguyên theo thứ tự tăng dần và in ra kết quả.',
          answers: `public class SortArray {
                    public static int[] sortArray(int[] arr) {
                        int n = arr.length;
                        
                        for (int i = 0; i < n - 1; i++) {
                            for (int j = 0; j < n - i - 1; j++) {
                                if (arr[j] > arr[j + 1]) {
                                    int temp = arr[j];
                                    arr[j] = arr[j + 1];
                                    arr[j + 1] = temp;
                                }
                            }
                        }
                        
                        return arr;
                    }

                    public static void main(String[] args) {
                        int[] numbers = {5, 3, 8, 1, 2};
                        int[] sorted = sortArray(numbers);

                        for (int num : sorted) {
                            System.out.print(num + " ");
                        }
                    }
                }
                `,
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(201);
    }, 10000);

    it('should checkAnswers false ', async () => {
      await pactum
        .spec()
        .withRequestTimeout(10000)
        .post('/chat/check_answers')
        .withBody({
          language: 'javaaa',
          question:
            'Viết một hàm trong Java để sắp xếp một mảng số nguyên theo thứ tự tăng  dần  và in ra kết quả.',
          answers: `public class SortArray {
                    public static int[] sortArray(int[] arr) {
                        int n = arr.length;
                        
                        for (int i = 0; i < n - 1; i++) {
                            for (int j = 0; j < n - i - 1; j++) {
                                if (arr[j] > arr[j + 1]) {
                                    int temp = arr[j];
                                    arr[j] = arr[j + 1];
                                    arr[j + 1] = temp;
                                }
                            }
                        }
                        
                        return arr;
                    }

                    public static void main(String[] args) {
                        int[] numbers = {5, 3, 8, 1, 2};
                        int[] sorted = sortArray(numbers);

                        for (int num : sorted) {
                            System.out.print(num + " ");
                        }
                    }
                }
                `,
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(400);
    }, 10000);
  });

  describe('user', () => {
    it('should get detail user', () => {
      return pactum
        .spec()
        .get('/users/me')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(200);
    });

    it('should change_occupational', () => {
      return pactum
        .spec()
        .post('/users/change_occupational')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .withBody({
          occupational: 'working',
        })
        .expectStatus(201);
    });

    it('should_throw_error_when_occupational_enum_is_invalid ', () => {
      return pactum
        .spec()
        .post('/users/change_occupational')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .withBody({
          occupational: 'teachere',
        })
        .expectStatus(400);
    });
  });

  describe('TimeTables', () => {
    it('should save timeTable', () => {
      return pactum
        .spec()
        .post('/time_table/save_timeTable')
        .withBody({
          table_number: 1,
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(201);
    });

    it('should save timeTable fail ', () => {
      return pactum
        .spec()
        .post('/time_table/save_timeTable')
        .withBody({
          table_number: 9999,
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(400);
    });

    it('should get timeTable', () => {
      return pactum
        .spec()
        .get('/time_table/get_time_tables/1')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(200)
        .stores('timeTableId', 'data[0].id');
    });
    it('should get timeTable fail ', () => {
      return pactum
        .spec()
        .get('/time_table/time_tables/9999')
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(404);
    });

    // it('should change Time_tables ', () => {
    //   return pactum
    //     .spec()
    //     .post('/time_table/change-date')
    //     .withBody({
    //       time_table_i: '$S{timeTableId}',
    //       table_number: 1,
    //       date: '2025-06-25',
    //     })
    //     .withHeaders({
    //       Authorization: 'Bearer $S{accessToken}',
    //     })
    //     .expectStatus(200);
    // });
  });

  describe('Answers', () => {
    it('should save Answers', () => {
      return pactum
        .spec()
        .post('/answers/save_answers')
        .withBody({
          time_tables_id: '$S{timeTableId}',
          exercises_number: 1,
          sessions_number: 1,
          solution: 'ok',
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(201);
    });

    it('should save Answers fail ', () => {
      return pactum
        .spec()
        .post('/answers/save_answers')
        .withBody({
          time_tables_id: '3123213231232132',
          exercises_number: 1,
          sessions_number: 1,
          solution: 'ok',
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(500);
    });
  });

  describe('api-piston runcode', () => {
    it('should run code', async () => {
      await pactum
        .spec()
        .withRequestTimeout(10000)
        .post('/api-piston/code_edit')
        .withBody({
          language: 'java',
          code: `class Solution {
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
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(201);
    }, 10000);

    it('should run code fail with language ', async () => {
      await pactum
        .spec()
        .withRequestTimeout(10000)
        .post('/api-piston/code_edit')
        .withBody({
          language: 'python',
          code: `class Solution {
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
        })
        .withHeaders({
          Authorization: 'Bearer $S{accessToken}',
        })
        .expectStatus(400);
    }, 10000);
  });

  afterAll(async () => {
    await app.close(); // <== cái này quan trọng
  });
});
