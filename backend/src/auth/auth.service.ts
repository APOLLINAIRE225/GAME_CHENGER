import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Profile } from '../entities/profile.entity';
import { Wallet } from '../entities/wallet.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Profile) private profiles: Repository<Profile>,
    @InjectRepository(Wallet)  private wallets:  Repository<Wallet>,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.profiles.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email déjà utilisé');

    const hash    = await bcrypt.hash(dto.password, 12);
    const profile = this.profiles.create({
      username: dto.username,
      email:    dto.email,
      password_hash: hash,
      phone:    dto.phone ?? null!,
    });
    await this.profiles.save(profile);
    await this.wallets.save(this.wallets.create({ user_id: profile.id, balance: 0 }));

    const { password_hash: _, ...user } = profile;
    return { token: this.sign(profile.id, profile.email), user };
  }

  async login(dto: LoginDto) {
    const profile = await this.profiles.findOne({ where: { email: dto.email } });
    if (!profile) throw new UnauthorizedException('Identifiants incorrects');

    const valid = await bcrypt.compare(dto.password, profile.password_hash);
    if (!valid) throw new UnauthorizedException('Identifiants incorrects');

    const { password_hash: _, ...user } = profile;
    return { token: this.sign(profile.id, profile.email), user };
  }

  private sign(userId: string, email: string) {
    return this.jwt.sign({ sub: userId, email });
  }
}
