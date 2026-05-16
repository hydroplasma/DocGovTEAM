import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, Bell, Lock } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">ตั้งค่า</h1>
        <p className="text-muted-foreground">จัดการการตั้งค่าของคุณ</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            ข้อมูลบัญชี
          </CardTitle>
          <CardDescription>ข้อมูลโปรไฟล์ของคุณ</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>ชื่อ</Label>
            <p className="text-sm font-medium mt-1">{user?.name}</p>
          </div>
          <div>
            <Label>อีเมล</Label>
            <p className="text-sm font-medium mt-1">{user?.email}</p>
          </div>
          <div>
            <Label>บทบาท</Label>
            <p className="text-sm font-medium mt-1 capitalize">{user?.role}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            การแจ้งเตือน
          </CardTitle>
          <CardDescription>จัดการการแจ้งเตือนของคุณ</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>เอกสารใหม่</Label>
            <Switch defaultChecked />
          </div>
          <div className="flex items-center justify-between">
            <Label>การอนุมัติ</Label>
            <Switch defaultChecked />
          </div>
          <div className="flex items-center justify-between">
            <Label>ข้อความสำคัญ</Label>
            <Switch defaultChecked />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            ความปลอดภัย
          </CardTitle>
          <CardDescription>จัดการความปลอดภัยของบัญชี</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline">เปลี่ยนรหัสผ่าน</Button>
        </CardContent>
      </Card>
    </div>
  );
}
