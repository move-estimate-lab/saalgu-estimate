import type { CaseVersion } from './estimate-route';
import type { StaffStatus } from '../contracts/request';

export interface StaffCase {
  owner: { key: string; id: string };
  name: string;
  phone: string;
  contactTime?: string;
  status: StaffStatus;
  revision: number;
  viewVersion: CaseVersion;
  photos: string[];
}
