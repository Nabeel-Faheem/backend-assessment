import { Module } from '@nestjs/common';
import { InvitesResolver } from './invites.resolver';
import { InvitesService } from './invites.service';

@Module({
  providers: [InvitesResolver, InvitesService],
  exports: [InvitesService],
})
export class InvitesModule {}
