export interface SeedUser {
  email: string;
  password: string;
  displayName: string;
}

export const SEED_USERS: SeedUser[] = [
  {
    email: 'warden@citadel.test',
    password: 'bloodmoon',
    displayName: 'ციტადელის მცველი',
  },
];
