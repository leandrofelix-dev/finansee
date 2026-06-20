import { AppToaster } from "@/components/organismos/AppToast";
import { Outlet } from "react-router-dom";

export function GuestLayout() {
  return (
    <>
      <Outlet />
      <AppToaster />
    </>
  );
}
