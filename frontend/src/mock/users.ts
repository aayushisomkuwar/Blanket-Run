import { UserProfile, UserRole } from '../types';

/**
 * DEMO-ONLY accounts for local frontend development when VITE_AUTH_MODE=mock.
 * Never use these accounts or client-side role checks in production.
 * Member 2 will connect Amazon Cognito Hosted UI / SRP authentication here.
 */
export const DEMO_USERS: Record<UserRole, UserProfile> = {
  [UserRole.COLLECTION_CENTRE]: {
    id: 'usr-cc-001',
    fullName: 'Meera Kulkarni',
    email: 'centre.demo@blanketrun.example',
    role: UserRole.COLLECTION_CENTRE,
    organizationName: 'Northside Community Collection Hub',
    location: 'Kothrud, Pune',
    contactNumber: '+91 98200 11402',
    joinedDate: '2026-10-08',
    isDemoAccount: true,
  },
  [UserRole.SHELTER]: {
    id: 'usr-sh-001',
    fullName: 'David Fernandes',
    email: 'shelter.demo@blanketrun.example',
    role: UserRole.SHELTER,
    organizationName: 'St. Jude Night Shelter',
    location: 'Shivajinagar, Pune',
    contactNumber: '+91 98200 22819',
    joinedDate: '2026-10-12',
    isDemoAccount: true,
  },
  [UserRole.VOLUNTEER]: {
    id: 'usr-vl-001',
    fullName: 'Ananya Deshmukh',
    email: 'volunteer.demo@blanketrun.example',
    role: UserRole.VOLUNTEER,
    location: 'Baner, Pune',
    contactNumber: '+91 98200 33945',
    joinedDate: '2026-10-19',
    isDemoAccount: true,
  },
};

export const MOCK_USER_DIRECTORY: UserProfile[] = Object.values(DEMO_USERS);
