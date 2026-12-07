import { ArrayMinSize, IsArray, IsInt } from 'class-validator';

export class AddPersonsDto {
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  userIds!: number[];
}
