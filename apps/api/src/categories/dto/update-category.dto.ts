import { IsHexColor, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/** Partial update — every field optional. */
export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: 'Name cannot be empty.' })
  @MaxLength(40)
  name?: string;

  @IsOptional()
  @IsHexColor({ message: 'Invalid color.' })
  color?: string;
}
