import { PrismaService } from '../prisma/prisma.service';
import { Injectable ,NotFoundException} from '@nestjs/common';
@Injectable()
export class LoginSessionsService {
    constructor(private prismaService:PrismaService){}

    async getAllTimeOnline(user_id:string):Promise<{status:boolean,message:string,data:{}}>{
        const AllTimeOnline=await this.prismaService.loginSessions.findMany({
            select:{
                user_id:true,
                date:true,
                session_duration:true,
            },
            where:{
                user_id
            }
        });

        return{
            status:true,
            message:"get all time online successful",
            data:AllTimeOnline
        }
    }
}
