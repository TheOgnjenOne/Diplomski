import { IsHexColor, IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty({ message: 'Name is required.' })
  @MaxLength(40)
  name!: string;

  @IsHexColor({ message: 'Invalid color.' })
  color!: string;
}
