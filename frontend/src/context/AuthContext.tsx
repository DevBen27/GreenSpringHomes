import { createContext } from "react";

export interface User {
  firstname: string;
  lastname: string;
  email: string;
  role: "tenant" | "propertyOwner" | "serviceProvider" | "admin";
  onboardingCompleted: boolean;
  phoneNumber?: string | null;
  whatsappNumber?: string | null;
  contactVisibility?: boolean;
}

export type VerifyEmailResponse = {
  message: string;
  token: string;
  user: User;
};
export interface ServiceProviderProfile {
  _id: string;
  user: string;
  service: string;
  description: string;
  experience: number;
  location: string;
  createdAt: string;
  updatedAt: string;
  image: {
  url: string;
  publicId: string;
};
whatsappNumber?: string | null;
}
export interface AuthContextType {
  currentUser: User | null;

  setCurrentUser: React.Dispatch<
    React.SetStateAction<User | null>
  >;

  login: (
    email: string,
    password: string
  ) => Promise<User>;

  googleLogin: (
    credential: string
  ) => Promise<User>;

  register: (
    firstname: string,
    lastname: string,
    email: string,
    password: string
  ) => Promise<{ email: string }>;

  registerOwner: (
    firstname: string,
    lastname: string,
    email: string,
    password: string
  ) => Promise<{ email: string }>;

  registerServiceProvider: (
    firstname: string,
    lastname: string,
    email: string,
    password: string
  ) => Promise<{ email: string }>;

  verifyEmail: ( email: string, code: string ) => Promise<VerifyEmailResponse>;
  serviceProviderProfile: ServiceProviderProfile | null;

  getServiceProviderProfile: () => Promise<void>;
  logout: () => void;
  googleRegisterTenant: (credential: string) => Promise<User>;
  googleRegisterPropertyOwner: (credential: string) => Promise<User>;
  googleRegisterServiceProvider: ( credential: string ) => Promise<User>;
  loading: boolean;
}

export const AuthContext =
  createContext<AuthContextType | null>(null);
