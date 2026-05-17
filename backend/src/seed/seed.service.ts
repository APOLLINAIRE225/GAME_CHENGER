import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { Profile } from '../entities/profile.entity';
import { Wallet } from '../entities/wallet.entity';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly log = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Profile) private profiles: Repository<Profile>,
    @InjectRepository(Wallet)  private wallets:  Repository<Wallet>,
    private config: ConfigService,
  ) {}

  async onApplicationBootstrap() {
    const email    = this.config.get<string>('ADMIN_EMAIL')!;
    const password = this.config.get<string>('ADMIN_PASSWORD')!;
    const username = this.config.get<string>('ADMIN_USERNAME', 'admin')!;

    if (!email || !password) return;

    const existing = await this.profiles.findOne({ where: { email } });
    if (existing) {
      // S'assurer que le rôle est bien admin
      if (existing.role !== 'admin') {
        await this.profiles.update(existing.id, { role: 'admin' });
        this.log.log(`Rôle admin mis à jour pour ${email}`);
      }
      return;
    }

    const hash    = await bcrypt.hash(password, 12);
    const profile = await this.profiles.save(
      this.profiles.create({ username, email, password_hash: hash, role: 'admin' })
    );
    await this.wallets.save(this.wallets.create({ user_id: profile.id, balance: 0 }));

    this.log.log(`✅ Compte admin créé : ${email}`);
  }
}
