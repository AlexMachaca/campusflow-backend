import { IsBoolean, IsNumber, IsString } from 'class-validator';

// Corresponde al mensaje "reading" (TCP) del contrato de protocolo.
export class CreateReadingDto {
  @IsString()
  nodeId: string;

  @IsNumber()
  distanceCm: number;

  @IsBoolean()
  occupied: boolean;

  @IsNumber()
  ts: number;
}
