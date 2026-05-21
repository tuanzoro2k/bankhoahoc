import {
  IsIn,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RequestOtpDto {
  @IsString()
  @MaxLength(20)
  phone!: string;

  @IsIn(['login', 'register'])
  purpose!: 'login' | 'register';
}

export class LoginOtpDto {
  @IsString()
  @MaxLength(20)
  phone!: string;

  @IsString()
  @Matches(/^\d{6}$/, { message: 'OTP phải gồm 6 chữ số' })
  code!: string;
}

export class RegisterOtpDto extends LoginOtpDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;
}
