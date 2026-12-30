import { IsEmail, IsString, Length, Matches, MaxLength } from 'class-validator';
export class RegisterDto {
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @Length(12, 128) password!: string;
  @IsString() @Length(2, 120) displayName!: string;
  @IsString() @Length(2, 120) organizationName!: string;
  @IsString() @Length(3, 60) @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) organizationSlug!: string;
}
