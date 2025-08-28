import { PrismaService } from '../prisma/prisma.service';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { languages } from '@prisma/client';

@Injectable()
export class LanguagesService {
  constructor(private prismaService: PrismaService) {}

  //get all languages
  async getAll(
  page: number = 1,
  limit: number = 10
): Promise<{
  status: boolean;
  message: string;
  data: languages[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  try {
    const skip = (page - 1) * limit;

    const [languages, total] = await this.prismaService.$transaction([
      this.prismaService.languages.findMany({
        skip,
        take: limit,
        orderBy: { id: 'asc' }, // Tuỳ bạn muốn sort theo gì
      }),
      this.prismaService.languages.count(),
    ]);

    return {
      status: true,
      message: 'get all languages successful',
      data: languages,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    };
  } catch (error) {
    console.log(error);
    throw new InternalServerErrorException('InternalServerError');
  }
}


  async addLanguages(
    language: string,
  ): Promise<{ status: boolean; message: string }> {
    try {
      const languages = await this.prismaService.languages.findMany();

      const lowerNames = languages.map((lang) => lang.name.toLowerCase());

      if (lowerNames.includes(language.toLowerCase())) {
        throw new BadRequestException(`Language "${language}" already exists`);
      }

      await this.prismaService.languages.create({
        data: { name: language },
      });

      return {
        status: true,
        message: 'add languages successful',
      };
    } catch (error) {
      // Nếu lỗi là HttpException thì ném lại
      if (error instanceof BadRequestException) {
        throw error;
      }

      // Nếu là lỗi khác thì có thể gói lại thành lỗi 500
      throw new InternalServerErrorException('Failed to add language');
    }
  }

  async deleteLanguages(id:number):Promise<{status:boolean,message:string,data:languages}>{
    try{
      const Languages= await this.prismaService.languages.delete({
        where:{
          id
        }
      });
      
      return{
        status:true,
        message:"deleteed language succsessful",
        data:Languages
      }
    }catch(error){
      console.log(error);
      throw new InternalServerErrorException("InternalServerError")
    }
  }

  

}
