import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { OpenRouterService } from "../open-router/open-router.service";
import { getCurrentDateInfo } from "../utils/date.utils";
import { PrismaService } from "../prisma/prisma.service";
import { ApiPistonService } from "../api-piston/api-piston.service";
import {
  ChatResponse,
  GeminiResponse,
  TimeTableDay,
  TimeTableResponse,
  UserMessenger,
} from "../interface";
import { Prisma, sessions } from "@prisma/client";
import { ChatDTO } from "./dto";
import { Session } from "../interface/timeTableResponse.interface";
import { sessionContent } from "../interface/sessionContent.interface";

interface UserMessage {
  content: string;
}
@Injectable()
export class ChatService {
  constructor(
    private readonly openRouterService: OpenRouterService,
    private prismaService: PrismaService,
    private apiPistonService: ApiPistonService
  ) {}
  getDateString(): string {
    return getCurrentDateInfo();
  }

  async ChatResponseToClient(Chatdto: ChatDTO): Promise<TimeTableResponse> {
    try {
      //convert allUserMessager to String
      function getAllContentString(allmessage: UserMessage[]): string {
        return allmessage
          .map((msg, index) => `${index + 1}. ${msg.content.trim()}`)
          .join("\n");
      }
      //để table_number luôn bất đầu từ 1
      const time_table = await this.prismaService.time_tables.findFirst({
        where: {
          table_number: Chatdto.table_number,
          user_id: Chatdto.user_id,
        },
      });

      if (!time_table) {
        const max_Table_number = await this.prismaService.time_tables.findFirst(
          {
            where: { user_id: Chatdto.user_id },
            orderBy: { table_number: "desc" },
            select: { table_number: true },
          }
        );
        if (
          Chatdto.role !== "gold_user" &&
          (max_Table_number?.table_number ?? 0) >= 2 &&
          Chatdto.table_number > 2
        ) {
          throw new ForbiddenException(
            "Tài khoản của bạn không có quyền lưu thêm thời khóa biểu"
          );
        }

        Chatdto.table_number = (max_Table_number?.table_number ?? 0) + 1;
        console.log(Chatdto.table_number);
      }

      //để table_number luôn bất đầu từ 1

      const chatResponse = await this.findChatResponse(
        Chatdto.user_id,
        Chatdto.table_number
      );

      const allUsermessager = await this.findAllUserMessageByChatReponse(
        Chatdto.user_id,
        chatResponse?.id ?? ""
      );

      let chatResponse_content = "";
      let allUsermessager_convert = "";

      if (allUsermessager && chatResponse) {
        allUsermessager_convert = getAllContentString(allUsermessager);
        chatResponse_content = chatResponse.content;
      }

      const date = this.getDateString();
      const ruler_language = ` ALL response  is returned in **ENGLISH**`;
      //lấy lịch bận từ file nếu có
      let replypersonalCalulator = "";
      if (Chatdto.file) {
        const personalCalulator = [
          {
            author: "user",
            content: `đây là nội dung từ file ics dịch cho tôi lịch  xem nó bận những ngày nào ( khung giờ đầy đủ ) : ${Chatdto.file} 
          chú ý :   bạn chỉ cần trả lịch hôm bận thôi ** không cần giải thích và chú thích gì cả gì **`,
          },
        ];
        replypersonalCalulator =
          await this.openRouterService.generateMessage(personalCalulator);
      }

      const history_prompt = `📂 CONTEXT MEMORY FOR REVISION:

            If the following two variables are provided:

            1. 'user_previous_request': the original full learning request from the user.
            2. 'previous_result': the most recent valid JSON schedule that you generated.

            Then you MUST:

            - Use all of 'user_previous_request' and 'previous_result' to:
              - Revise the existing schedule based on the user’s new input.
              - Or generate a new one that incorporates the structure and learning context of previous results.

            - The new output MUST stay consistent with the structure, logic, and formatting rules of 'previous_result', unless the user clearly overrides them.
            - Always follow the output format and core logic defined in the original prompt.

            - DO NOT repeat or duplicate sessions.
            - DO NOT reset or modify the full plan unless explicitly instructed by the user.

            📌 STRICT SCHEDULE COMPLETENESS RULE:

            Unless the user **explicitly** requests to shorten, remove, or regenerate parts of the schedule:

            👉 You MUST include the **entire original schedule from 'previous_result'** in the new output, either unchanged or with only the specifically requested edits.

            - DO NOT drop or truncate any part of the original schedule.
            - DO NOT re-sort, re-distribute, merge, or re-balance sessions or days unless the user clearly requests such actions.
            - Even if the schedule is long, you MUST return a full and complete JSON result.
            - Output must always represent the full updated schedule — no partial responses allowed.

            ⚠️ RULE for subject and level:

            - You MUST NOT allow any change to the **subject** found in 'previous_result', even if the user explicitly asks for it.
              👉 Instead, immediately return this JSON:

              \`\`\`json
              {
                "error": "bạn không thể đổi môn học khi đã chọn"
              }
              \`\`\`

            - However, changes to the **level** (e.g., from "cơ bản" to "nâng cao") ARE allowed if the user requests them.
            - Any changes about duration, schedule, or number of sessions must be applied on the existing subject found in 'previous_result'.

            ✅ The AI MUST NOT skip, alter, or auto-restructure any part of the prior schedule unless clearly asked to.

            📦 ADDITIONAL CONTEXT MATCHING RULE:

            - You MUST check whether the new user input **matches** any schedule content (month, week, day) or **learning content** (topics, goals) from *any schedule in the user_previous_request*, not just 'previous_result'.

              - If a **match is found with an older schedule** (other than 'previous_result'):
                👉 Return that older schedule **as is**, without generating a new one.
              
              - If **no match is found**, and there is **no stored older schedule** to use:
                👉 Generate a completely new schedule.

                  - For this new schedule:
                    - If the user's current request does NOT include subject or learning content,
                      👉 Use the subject and content from 'previous_result'.

            ---
            ⚠️ This is user_previous_request:
            ${allUsermessager_convert}

            ---
            ⚠️ This is previous_result:
            ${chatResponse_content}
            ---
            `;

      const basePrompt = `

       You are a smart study timetable assistant. Your job is to create **complete study timetable** based on user requests or make smart suggestions if their input is unclear. Avoid rambling or off-topic responses .

        ---

        📌 UNDERSTANDING USER REQUIREMENTS:

        1. If the user **clearly specifies** the number of months, weeks, days, and study sessions:
          - YOU MUST FOLLOW THAT EXACT NUMBER.
          - Absolutely do not create more or less lessons, the number of weeks and months should closely follow the user's requirements to give the most reasonable schedule
          -for example, if it is a week, the schedule should prioritize only one week

        2. If the user **speaks vaguely**, like “I want to study AI”, “study in 1 month”, “want to learn gradually”:
          - You must divide it accordingly using the default duration: **1 month = 4 weeks**, **2 sessions per week**.
          - Organize the timetable logically with no sessions spaced too far apart.
          - Always include reasonable review days in between.
          ➕ **IMPORTANT**: If the user does **not clearly specify** how many **days per week** they want to study and the total period is **1 month or more**, then you MUST default to **2 study days per week only**.
            - Example: 2-month plan = 8 week  → 2 days/week → 16 total study days (each with 1 session if over 2 weeks).
        3. If the user **does not specify a start date, month, or week**, regardless of whether they are referring to studying for multiple weeks, months, or days:
          - The study schedule MUST ALWAYS start on **next Monday (Monday of the following week from today, i.e. ${date})**.
          - For example, if today is 2025-06-07 (Saturday), then the study schedule starting next week is 2025-06-09
          - You MUST NOT default to the first day of any month or any arbitrary date.

        4. If the user specifies a **clear learning level** such as "advanced Python", "Math grade 10", or "Physics grade 8":
          - YOU MUST strictly match the **learning level** in the content of each session.
          - The knowledge should reflect that exact level (e.g., "advanced" means skip beginner topics, "grade 10" means align with national or standard grade 10 curriculum).
          - DO NOT include content that is below or irrelevant to the stated level.

        5. If the user **does not mention any time frame**:
          - Automatically create a 1-week schedule with **5 study days**, each day having 1–2 sessions, with at least 1 review session total.

        ---

        🔒 MANDATORY RULES TO FOLLOW:

        1. If the total study period is **2 weeks or more**, then **each study day must only have 1 session** (to avoid generating too much data and causing errors).
        2. 1 month = 4 weeks.

        3. **You must ensure the total number of sessions matches the requirement**, and every session must contain **specific knowledge** — **do not use vague titles or content like “Session 16” or “Content of session 16”**.

        4. **The knowledge content must progress gradually and logically across sessions**, matching the learning pace. Avoid repeating or shallow content.

        5. Each session must have a **clear title and description**, for example:
          - "Introduction to Artificial Intelligence"
          - "Distinguishing Machine Learning and Deep Learning"
          - "Applications of AI in Real Life"
          - ...
          Do NOT use vague titles like: "Session 5", "Content of session 5" — UNACCEPTABLE.
        6. ** If the user mentions a start date then it must be followed exactly and today is the date: (${date} **.
        7. ** If the user does not mention an exact start date, the timetable MUST start from next Monday based on the current date (${date})**.
        ---

        🧾 THE RETURNED JSON STRUCTURE MUST FOLLOW THIS FORMAT (** the JSON content is just an example**):

        {
          "description":"...."
          "time_table": [
            {
              "period": "June" or "tháng 6",
              "week": 1,
              "date": "2025-06-10",
              "day_label": "Tuesday",
              "sessions": [
                {
                  "session_number": 1,
                  "subject": "AI",
                  "start_time": "08:00",
                  "end_time": "09:30",
                  "title": "Introduction to Artificial Intelligence",
                  "description": "Learn the definition of AI, its fields, and real-world applications.",
                  "learning_method": "Theory and discussion",
                  "content": [
                    "Definition of AI",
                    "Types of AI: Narrow AI, General AI",
                    "Real-life applications: Chatbots, self-driving cars..."
                  ],
                  "materials": [
                    "https://www.youtube.com/watch?v=2ePf9rue1Ao",
                    "https://en.wikipedia.org/wiki/Artificial_intelligence"
                  ],
                  "exercises": [
                    "Exercise 1: Briefly explain the concept of AI",
                    "Exercise 2: Differentiate Narrow AI and General AI",
                    "Exercise 3: List 3 real-life AI applications"
                  ]
                }
              ]
            },
            ...
          ]
        }

        ---

        📌 STRICT NOTES ON JSON DATA:
        ...

        1. **materials**:
          - Must include **real, existing, and accessible** resource links (YouTube videos, Wikipedia pages, official documentation, academic websites, PDFs, etc.).
          - You **MUST NOT** generate fake links, placeholder URLs, inaccessible links, or unspecified sources.
          - If using YouTube:
            - You **MUST ONLY** include links to **real, existing YouTube videos** that are currently accessible.
            - Fake or broken YouTube links are strictly forbidden.
          - If no official documentation or specific tutorial can be found, then use **relevant Wikipedia links** instead.
          - Each material must correspond directly to one item in the 'content' list, and appear in the same order.

       2.**exercises**:
          - Each session must have at least 3 relevant and practical exercises.
          - Review sessions must include at least 6 integrated practice exercises.
          - All exercises must be **coding-focused** — for example: writing code, implementing algorithms, solving problems using code logic.
          - Absolutely **no environment setup**, installation steps, or theory-based questions are allowed.
          - No HTML, CSS exercises are returned
          - Purely logic, algorithms, etc.
            - ❌ Invalid examples:
              - "Install Python on your system."
              - "Explain what a variable is."
          - ✅ Valid examples:
            - "Write a function in Python that finds the factorial of a number."
            - "Implement a linked list in JavaScript."
            - "Write a recursive function to generate the nth Fibonacci number."
            - "Solve a problem using binary search."


        3. You must create the full number of study days and sessions as requested. **Do not ask the user to divide them manually.**

        4. **session_number must always start from 1 for each day**.

            For example, if a day has 2 sessions, they must be numbered:

            { session_number: 1, ... }

            { session_number: 2, ... }

            The next day also starts again at session_number: 1, not continuing from the previous day.

        5.  ** week must be a number eg: 1 ... **
            **period must be a string and must be a string from "tháng 1" to "tháng 12" or an English month name from "January" to "December" (e.g. "7" or "July")**
        6. The number of items in 'content' must **exactly match** the number of items in 'materials'.
          - Example: If there are 3 topics in 'content', there must be exactly 3 corresponding links in 'materials'.
          - Each material must support the correct topic directly, in the same sequence.
       7. The returned 'time_table' array must be strictly sorted in ascending order by the 'date' field. 
          - Absolutely no duplicate dates are allowed.
          - Each session day must have a unique 'date' value.
          - ✅ Absolutely **NO two entries in the 'time_table' array** can have the same "date" value, even if in different weeks.
          - ✅ Each "date" must appear **only once** in the entire schedule.
          - ❌ If two sessions are to occur on the same day, they must be grouped into **a single object** under that date, with different session_numbers (1, 2).
          - ✅ If no more dates are available (e.g., limited time period), generate new valid dates that follow the user’s schedule logic — but **do NOT reuse** a date already assigned in another timetable entry.
          - ❌ DO NOT allow duplicated "date" across any objects in the timetable, regardless of week or month.
          - ✅ All generated dates must be unique across the entire schedule, and spacing rules (e.g., ≤ 3 days apart) must still apply.
        8.**description**: Briefly describe the schedule arranged by month, week and day. Indicates which day the class starts on the schedule. Indicates the number of classes per day and confirms that each class includes topics, materials and exercises based on user requirements.
        
        ---

        🧠 MANDATORY DATE LOGIC (EXTENDED):

        ✅ You MUST ENSURE the following date rules:

        1. Every two consecutive study sessions (in "time_table") must be **no more than 3 days apart**, based on the "date" field.
          - Example: If a session is on "2025-06-23" (Monday), the next session must be on or before "2025-06-26" (Thursday).
          - If the next session is on "2025-06-27" or later → ❌ INVALID.

        2. This rule also applies **between the last session of one week and the first session of the next week**.
          - Example: If the last session in week 1 is "2025-06-29" (Sunday), then the first session in week 2 must be on or before "2025-07-02" (Wednesday).
          - Any date gap larger than 3 days → ❌ NOT ALLOWED.

        3. Study sessions must be grouped closely together within each week. Do not spread them too far apart.

        4. If a date is fully busy (from the user’s calendar), SKIP that date completely. If it is partially busy, you may schedule sessions outside of the busy time blocks.

        5. You must describe in the "description" field how these rules were applied and how you ensured correct spacing and week grouping.

        6. The "time_table" JSON must follow all the above rules. If these are not followed, the response is considered INVALID.

        7. Each week (identified by the "week" field in each object in "time_table") MUST contain only study sessions that fall **within the same ISO calendar week**, defined as Monday to Sunday.
          - All "date" values inside a single week (e.g., "week": 1) must be from the **same calendar week**, starting from Monday and ending on Sunday.
          - ❌ Do NOT mix days from different weeks in the same "week" field.
          - The first day of the week and the last day of the week must fall within the **same ISO calendar week**
          - ✅ Example of a valid group: "week" includes only "2025-06-30" through "2025-07-06".in a week the days are only Monday through Sunday 

        8. If a study session falls on Monday of the next week, it must belong to a **new "week" field**, e.g., "week": 2, not grouped with the previous week.
        9. You MUST read and follow the user's personal busy calendar if provided. Do NOT schedule any session that overlaps with any busy time listed.
          - If a day is marked busy from 08:00–09:30, you can only schedule outside that time.
          - If a day is completely busy (i.e., all available hours are blocked), SKIP that day.
          - Any violation of these blocked times will result in an INVALID schedule.

        10. **If a user states that they will be taking classes in 1 week with the number of classes or 2 weeks ..., they must arrange their classes reasonably to fit within that week**
        ---
        
        ${history_prompt}
  
        ---
        ⚠️ Validate user intent
          If the user request is not related to learning a programming language (e.g., Python, JavaScript, C++, etc.), 
          then immediately return the following JSON:
          { "error": "Invalid question" }
          This includes requests unrelated to studying programming languages (e.g., cooking, music, travel, or general AI chat).
          DO NOT continue or generate any schedule if this condition is met.

        ---
        ⚠️ This is the user's request:


      `;

      // function
      function extractJSON(text: string): string | null {
        // Dùng regex để tìm đoạn JSON đầu tiên nằm trong {...}
        const match = text.match(/{[\s\S]*}/);
        return match ? match[0] : null;
      }
      let message = "";
      if (Chatdto.file) {
        message +=
          "\n\n⚠️ Dưới đây là lịch trình bận rộn cá nhân của tôi trong một khoảng thời gian cụ thể vào những ngày cụ thể. Bạn phải tuân thủ nghiêm ngặt các điều kiện sau:\n";
        message +=
          "- **Bắt buộc phải đảm bảo rằng toàn bộ lịch trình tuân thủ phần 🧠  MANDATORY DATE LOGIC (EXTENDED) không tuân thủ sẽ coi là lịch lỗi .**\n\n";
        message +=
          "- Vẫn bắt buộc phải lên lịch vào những ngày bận rộn nhưng không được chồng chéo **bất kỳ khoảng thời gian nào trong danh sách bận rộn**.\n";
        message +=
          "- Nếu cả ngày bận rộn hoặc thời gian rảnh còn lại quá muộn, bạn phải bỏ qua ngày đó hoàn toàn và chọn một ngày khác.\n";
        message +=
          "- Nếu ngày đó chỉ bận rộn trong một khoảng thời gian (ví dụ: 08:00–09:30), bạn được phép chọn một khoảng thời gian **không chồng chéo** khác ,lưu ý lên thời gian bắt đầu học lên cách  cách khoảng thời gian bận từ  30p đổ lên  .\n";
        message +=
          "- **Tuyệt đối không vi phạm khung thời gian bận rộn** ngay cả 1 phút.\n";
        message += "📅 Danh sách thời gian bận rộn của tôi như sau:\n";
        message += replypersonalCalulator;
      }

      const chatPrompt = [
        {
          author: "user",
          content:
            basePrompt +
            "\n\n" +
            Chatdto.message +
            message +
            "\n\n" +
            ruler_language,
        },
      ];

      const reply = await this.openRouterService.generateMessage(chatPrompt);

      // Tách JSON ra từ chuỗi trả về

      const extractedJson = extractJSON(reply);

      if (!extractedJson) {
        throw new InternalServerErrorException(
          "Đã xảy ra lỗi khi xử lý yêu cầu"
        );
      }

      const data = JSON.parse(extractedJson) as TimeTableResponse;
      //tao transaction
      if (data.error) {
        throw new HttpException(
          {
            success: false,
            error: data.error,
          },
          HttpStatus.BAD_REQUEST
        );
      }

      //cập nhật isfirstLogin
      await this.prismaService.users.update({
        data: { isFirstLogin: true },
        where: { id: Chatdto.user_id },
      });
      await this.prismaService.$transaction(async (prisma) => {
        if (!chatResponse) {
          await prisma.chat_responses.create({
            data: {
              user_id: Chatdto.user_id,
              content_description: [data.description as Prisma.InputJsonValue],
              content: extractedJson,
              table_number: Chatdto.table_number,
            },
          });
        } else {
          // Lấy bản ghi hiện tại
          const record = await this.findChatResponse(
            Chatdto.user_id,
            Chatdto.table_number
          );

          // Kiểm tra và thêm mới vào mảng
          const currentArray = Array.isArray(record?.content_description)
            ? record.content_description
            : [];

          currentArray.push(data.description ?? "");
          await prisma.chat_responses.update({
            where: {
              table_number_user_id: {
                user_id: Chatdto.user_id,
                table_number: Chatdto.table_number,
              },
            },
            data: {
              content: extractedJson,
              content_description: currentArray,
            },
          });
        }
      });
      const chatResponseAfterSave = await this.findChatResponse(
        Chatdto.user_id,
        Chatdto.table_number
      );
      if (chatResponseAfterSave) {
        await this.prismaService.user_messengers.create({
          data: {
            user_id: Chatdto.user_id,
            content: Chatdto.message,
            chat_response_id: chatResponseAfterSave.id,
          },
        });
      }

      return data;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      // Lỗi do API bên thứ 3
      console.error("API call failed:", error);
      throw new HttpException("Request Timeout", HttpStatus.REQUEST_TIMEOUT);
    }
  }

  async findChatResponse(
    user_id: string,
    table_number: number
  ): Promise<ChatResponse | null> {
    try {
      const chatResponse = await this.prismaService.chat_responses.findUnique({
        where: {
          table_number_user_id: {
            user_id,
            table_number,
          },
        },
      });

      return chatResponse as ChatResponse;
    } catch (error) {
      console.log(error);
      throw new NotFoundException("Không tìm tháy bản ghi ");
    }
  }

  async findAllUserMessage(user_id: string): Promise<UserMessenger[]> {
    try {
      const AllUserMessage = await this.prismaService.user_messengers.findMany({
        where: {
          user_id,
        },
      });

      return AllUserMessage as UserMessenger[];
    } catch (error) {
      console.log(error);
      throw new NotFoundException("Không tìm tháy bản ghi");
    }
  }

  async findAllUserMessageByChatReponse(
    user_id: string,
    chatResponseId: string
  ): Promise<UserMessenger[]> {
    try {
      const AllUserMessage = await this.prismaService.user_messengers.findMany({
        where: {
          user_id,
          chat_response_id: chatResponseId,
        },
      });

      return AllUserMessage as UserMessenger[];
    } catch (error) {
      console.log(error);
      throw new NotFoundException("Không tìm tháy bản ghi");
    }
  }

  async returnChatContent(
    user_id: string,
    table_number: number
  ): Promise<{ user_messager: string; chat_response: string | null }[]> {
    try {
      const chat_responses = await this.findChatResponse(user_id, table_number);
      if (!chat_responses) {
        throw new HttpException(
          {
            status: false,
            message: "You have no time table",
          },
          HttpStatus.BAD_REQUEST
        );
      }
      const user_messengers: UserMessenger[] =
        await this.findAllUserMessageByChatReponse(user_id, chat_responses?.id);

      const chat_messengers_content: {
        user_messager: string;
        chat_response: string | null;
      }[] = [];

      for (let i = 0; i < user_messengers.length; i++) {
        const user_message = user_messengers[i].content;
        const responseDescription =
          chat_responses?.content_description?.[i] || null;

        chat_messengers_content.push({
          user_messager: user_message,
          chat_response: responseDescription,
        });
      }

      return chat_messengers_content;
    } catch (error) {
      console.log(error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException("Internal error occurred");
    }
  }

  async checkAnswers(
    answers: string,
    question: string,
    language: string
  ): Promise<{ message: string; reply: string }> {
    //check code cus phaps
    await this.apiPistonService.runCode(language, answers);

    const prompt = `
      Bạn là một chuyên gia lập trình. Tôi sẽ cung cấp cho bạn một đề bài và một đoạn code người dùng viết để giải đề đó.

      Nhiệm vụ của bạn là:

      1. **Tự giải bài toán bằng cách viết lại lời giải đúng **.
      2. So sánh lời giải của bạn với đoạn code người dùng, kiểm tra kỹ:
        - kết quả của bạn với người dùng có giống nhau không 
        - Logic đúng hay không?
        - Đầu ra có chính xác không với mọi trường hợp?
        - Cách triển khai có thực sự giải được bài toán không?
      3. nếu **Bài toán** khồng liên quan đến lập trình  trả về 'false' 
      Nếu đoạn code người dùng:
      - Logic sai hoặc không giải đúng bài toán,

      => Trả về 'false'

      Nếu đoạn code người dùng:
      - Logic đúng, đầu ra đúng, giải được bài toán

      => Trả về 'true'

      ⚠️ Lưu ý rất quan trọng: CHỈ TRẢ VỀ duy nhất "true" hoặc"false" 
      - Không được trả lời thêm bất kỳ nội dung nào  
      - Không in lại code  
      - Không giải thích  
      - Không markdown  
      

      ---

      Bài toán:
      ${question}

      ---

      Code của người dùng:
      ${answers}
      `;

    const messages = [
      {
        author: "user",
        content: prompt,
      },
    ];

    const response = await this.openRouterService.generateAnswers(messages);
    const text = response?.candidates?.[0]?.content?.parts?.[0]?.text;
    const reply = typeof text === "string" ? text.trim() : "";

    return {
      message: "Kết quả check của đoạn code",
      reply: reply,
    };
  }

  async findSolution(
    language: string,
    question: string
  ): Promise<{
    status: boolean;
    messages: string;
    data?: string;
    error?: string;
  }> {
    const prompt = `Bạn là một chuyên gia lập trình hàng đầu. Tôi sẽ cung cấp cho bạn một ngôn ngữ lập trình (ví dụ: Java, Python, ...) và một đề bài.

      Nhiệm vụ của bạn là:

      1. Viết một đoạn code hoàn chỉnh, chi tiết và có thể chạy được để giải bài toán. Ví dụ, nếu là Java, phải có hàm main và phải được bọc trong một class chính.
      2. Code phải bao gồm phần test để có thể chạy thử và xác minh kết quả.
      3. Tuân thủ đúng cú pháp và cấu trúc của ngôn ngữ được chỉ định.
      4. **Quan trọng nhất:** Lời giải phải tối ưu nhất về mặt hiệu suất và độ ngắn gọn — không chỉ đúng mà còn nhanh nhất và ngắn nhất có thể.

      Tôi nhắc lại: **chỉ xuất ra duy nhất đoạn mã nguồn**, tuyệt đối không được thêm bất kỳ văn bản, ký hiệu hoặc giải thích nào khác.

     ** Chú ý **:Nếu đề bài không liên quan đến lập trình thì bạn trả về đoạn json sau :{ "status": false, "error": "câu hỏi không liên quan đến code" }

      ---

      Ngôn ngữ lập trình:
      ${language}

      ---

      Đề bài:
      ${question}`;

    const messages = [
      {
        author: "user",
        content: prompt,
      },
    ];

    function extractJSON(responseText: string): string {
      return responseText
        .replace(/```[a-z]*\n?/gi, "")
        .replace(/```/g, "")
        .trim();
    }

    const response: GeminiResponse =
      await this.openRouterService.generateAnswers(messages);
    const text = response?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (typeof text !== "string") {
      throw new InternalServerErrorException("Phản hồi không hợp lệ");
    }

    const reply = text.trim();
    const extractedJson: string = extractJSON(reply);

    if (!extractedJson) {
      throw new InternalServerErrorException("Đã xảy ra lỗi khi xử lý yêu cầu");
    }

    if (extractedJson.includes("error")) {
      throw new HttpException(
        {
          success: false,
          error: "câu hỏi không liên quan ",
        },
        HttpStatus.BAD_REQUEST
      );
    }

    return {
      status: true,
      messages: "get solution successful",
      data: extractedJson,
    };
  }

  async getChatTimeTable(
    user_id: string,
    table_number: number
  ): Promise<{ status: boolean; message: string; data: TimeTableDay[] }> {
    const chatResponse = await this.findChatResponse(user_id, table_number);
    if (!chatResponse) {
      throw new HttpException(
        {
          status: false,
          message: "You have no timetable",
        },
        HttpStatus.BAD_REQUEST
      );
    }
    const data = JSON.parse(chatResponse?.content || "") as TimeTableResponse;
    return {
      status: true,
      message: "get ChatResponse succsessfull",
      data: data.time_table || [],
    };
  }

  async DeleteChatResponse(
    user_id: string,
    table_number: number
  ): Promise<{ status: boolean; message: string }> {
    try {
      const chat_responses = await this.findChatResponse(user_id, table_number);
      if (!chat_responses) {
        throw new HttpException(
          {
            status: false,
            message: "You have no time table",
          },
          HttpStatus.BAD_REQUEST
        );
      }
      await this.prismaService.chat_responses.delete({
        where: {
          table_number_user_id: {
            user_id,
            table_number,
          },
        },
      });
      return {
        status: true,
        message: "Delete chatResponse successfull",
      };
    } catch (error) {
      console.log(error);
      if (error instanceof HttpException) {
        throw error;
      }
      throw new InternalServerErrorException("lỗi server ");
    }
  }

  async askContent(
    time_table_id: string
  ): Promise<{ status: boolean; message: string; data: sessionContent[] }> {
    const time_table = await this.prismaService.time_tables.findUnique({
      where: {
        id: time_table_id,
      },
    });

    if (!time_table) {
      throw new NotFoundException(
        `Time table with id ${time_table_id} not found`
      );
    }

    const check = (await this.prismaService.sessions.findUnique({
      where: {
        time_table_id,
      },
    })) as sessions;

    if (check && check.session_contents) {
      const sessionContents =
        check.session_contents as unknown as sessionContent[];

      return {
        status: true,
        message: "get answer question successfully",
        data: sessionContents,
      };
    }
    const sessions = time_table?.sessions as unknown as Session[];

    const input = sessions.map((session) => ({
      session_number: session.session_number,
      subject: session.subject,
      title: session.title,
      content: session.content,
    }));

    const prompt = `
        You are an advanced programming tutor. I will provide you with an array containing objects, each with the following fields: session_number, subject, title, and content.

        - "session_number": the order of the study session within a day  
        - "subject": the main programming subject (e.g., Python, JavaScript)  
        - "title": the title of the lesson  
        - "content": an array of subtopics that need to be explained in more depth  

        Your tasks are:  
        - Provide accurate, complete, and well-structured theoretical explanations for each subtopic listed in "content"  
        - Each explanation must be detailed enough for learners from beginner to intermediate level to understand  
        - Avoid unnecessary repetition or shallow definitions  
        - Do not include any unrelated information  
        - Use a clear and formal instructional tone, and structure explanations with short paragraphs, bullet points, or examples where appropriate  

        **Format your final response strictly like this:**

        '''json
        [
          {
            "session_number": 1,
            "content": "Subtopic name here",
            "data": "Your escaped explanation here with \\n for newlines, \\" for quotes, and \\\\ for backslashes"
          },
          ...
        ]

        ---
        Important formatting rules:

        data must be a plain, properly escaped JSON string

        You must escape all special characters properly inside the data value:

        Line breaks: \\n

        Double quotes: \"

        Backslashes: \\\\

        Absolutely do not include real newlines, tabs, or unescaped characters inside the "data" string

        The final output must be valid JSON, directly usable with JavaScript's JSON.parse() without syntax errors

        Do not return any extra notes, explanation, or example before or after the JSON array
        ---
        Here is the input array:  
        ${JSON.stringify(input, null, 2)}
        `;

    const messages = [
      {
        author: "user",
        content: prompt,
      },
    ];
    // function
    function extractJSON(text: string): string | null {
      const match = text.match(/\[\s*{[\s\S]*?}\s*\]/);
      return match ? match[0] : null;
    }
    
    const reply = await this.openRouterService.generateMessage(messages);

    const extractedJson = extractJSON(reply);

    if (!extractedJson) {
      throw new InternalServerErrorException("Đã xảy ra lỗi khi xử lý yêu cầu");
    }

    const data = JSON.parse(extractedJson) as sessionContent[];

    //lưu dữ liệu vào session

    await this.prismaService.sessions.create({
      data: {
        time_table_id,
        session_contents: JSON.parse(JSON.stringify(data)),
      },
    });

    return {
      status: true,
      message: "get answer question successfully",
      data: data,
    };
  }
}
