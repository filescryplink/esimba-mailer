import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <div className="mx-auto mt-16 max-w-sm rounded-lg bg-white p-6 shadow">
      <h1 className="mb-1 text-xl font-bold text-[#0876ce]">✈️ ESIMBA Mailer</h1>
      <p className="mb-6 text-sm text-slate-500">
        Đăng nhập quản trị để gửi email mời đối tác.
      </p>
      <LoginForm />
    </div>
  );
}
