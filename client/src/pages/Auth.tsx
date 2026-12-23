import { AuthCard } from "@/components/auth/AuthCard";
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthLayout } from "@/components/auth/AuthLayout";

export default function Auth() {
  return (
    <AuthLayout>
      <AuthCard
        title="Welcome back"
        subtitle="Login to manage your dealership."
      >
        <LoginForm />
      </AuthCard>
    </AuthLayout>
  );
}
