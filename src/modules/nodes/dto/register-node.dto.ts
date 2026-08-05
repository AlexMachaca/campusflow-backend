import { IsString } from 'class-validator';

// Corresponde al mensaje "hello" (UDP) del contrato de protocolo.
export class RegisterNodeDto {
  @IsString()
  nodeId: string;

  @IsString()
  zone: string;

  @IsString()
  sensorType: string;
}
