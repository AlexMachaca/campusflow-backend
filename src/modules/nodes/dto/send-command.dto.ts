import { IsString } from 'class-validator';

export class SendCommandDto {
  @IsString()
  action: string;
}
