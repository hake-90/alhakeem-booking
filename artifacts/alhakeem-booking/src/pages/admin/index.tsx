import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { useState } from "react";
import { 
  useListBookings, 
  useGetBookingStats, 
  useUpdateBookingStatus, 
  useDeleteBooking,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, CheckCircle, Clock, Trash2, XCircle, LogOut, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { useAdminAuth } from "@/hooks/use-admin-auth";

function AdminLogin({ onLogin }: { onLogin: (key: string) => void }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim()) { setError(true); return; }
    onLogin(key.trim());
  };

  return (
    <div dir="rtl" className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white">لوحة تحكم الحكيم</h1>
          <p className="text-muted-foreground text-sm mt-2">أدخل كلمة المرور للمتابعة</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="password"
            placeholder="كلمة المرور"
            value={key}
            onChange={(e) => { setKey(e.target.value); setError(false); }}
            className={`h-12 text-right text-lg ${error ? "border-destructive" : ""}`}
            autoFocus
          />
          {error && <p className="text-destructive text-sm text-right">الرجاء إدخال كلمة المرور</p>}
          <Button type="submit" className="w-full h-12 text-base font-bold">
            دخول
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { isAuthed, login, logout } = useAdminAuth();

  if (!isAuthed) return <AdminLogin onLogin={login} />;

  return <AdminDashboardInner onLogout={logout} />;
}

function AdminDashboardInner({ onLogout }: { onLogout: () => void }) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  const queryClient = useQueryClient();
  const formattedDate = format(selectedDate, 'yyyy-MM-dd');
  
  const { data: stats, isLoading: statsLoading } = useGetBookingStats();
  const { data: bookings, isLoading: bookingsLoading } = useListBookings({
    date: formattedDate,
    status: statusFilter !== "all" ? statusFilter : undefined
  });
  
  const updateStatus = useUpdateBookingStatus();
  const deleteBooking = useDeleteBooking();

  const handleStatusChange = (id: number, status: string) => {
    updateStatus.mutate({ id, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/bookings'] });
        queryClient.invalidateQueries({ queryKey: ['/api/bookings/stats'] });
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذا الحجز؟")) {
      deleteBooking.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ['/api/bookings'] });
          queryClient.invalidateQueries({ queryKey: ['/api/bookings/stats'] });
        }
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed': return <Badge variant="success" className="px-3 py-1 text-sm">مؤكد</Badge>;
      case 'pending': return <Badge variant="warning" className="px-3 py-1 text-sm">قيد الانتظار</Badge>;
      case 'completed': return <Badge variant="secondary" className="px-3 py-1 text-sm">مكتمل</Badge>;
      case 'cancelled': return <Badge variant="destructive" className="px-3 py-1 text-sm">ملغي</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-background text-foreground pb-20 font-sans">
      
      {/* Top Navbar */}
      <nav className="bg-card border-b border-border sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center text-primary">
              <Calendar className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-white">لوحة تحكم الحكيم</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm font-bold text-muted-foreground hidden md:block">
              {format(new Date(), 'EEEE، d MMMM', { locale: ar })}
            </span>
            <Button variant="ghost" size="sm" onClick={onLogout} className="flex items-center gap-2 text-muted-foreground hover:text-destructive">
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">خروج</span>
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 space-y-8">
        
        {/* Stats Grid */}
        <section>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            <span>إحصائيات اليوم</span>
          </h2>
          {statsLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1,2,3,4].map(i => <div key={i} className="h-28 bg-card rounded-xl animate-pulse" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-border">
                <CardContent className="p-6">
                  <p className="text-muted-foreground text-sm font-bold mb-1">إجمالي الحجوزات</p>
                  <p className="text-3xl font-extrabold text-white">{stats?.todayTotal || 0}</p>
                </CardContent>
              </Card>
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-6">
                  <p className="text-primary text-sm font-bold mb-1">المؤكدة</p>
                  <p className="text-3xl font-extrabold text-white">{stats?.todayConfirmed || 0}</p>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardContent className="p-6">
                  <p className="text-yellow-500 text-sm font-bold mb-1">قيد الانتظار</p>
                  <p className="text-3xl font-extrabold text-white">{stats?.todayPending || 0}</p>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardContent className="p-6">
                  <p className="text-muted-foreground text-sm font-bold mb-1">كل الحجوزات</p>
                  <p className="text-3xl font-extrabold text-white">{stats?.totalAllTime || 0}</p>
                </CardContent>
              </Card>
            </div>
          )}
        </section>

        {/* Filters and Controls */}
        <section className="bg-card p-4 rounded-2xl border border-border flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
            <Button 
              variant={statusFilter === "all" ? "default" : "outline"}
              onClick={() => setStatusFilter("all")}
              className="rounded-full"
            >الكل</Button>
            <Button 
              variant={statusFilter === "pending" ? "default" : "outline"}
              onClick={() => setStatusFilter("pending")}
              className="rounded-full"
            >قيد الانتظار</Button>
            <Button 
              variant={statusFilter === "confirmed" ? "default" : "outline"}
              onClick={() => setStatusFilter("confirmed")}
              className="rounded-full"
            >مؤكد</Button>
            <Button 
              variant={statusFilter === "completed" ? "default" : "outline"}
              onClick={() => setStatusFilter("completed")}
              className="rounded-full"
            >مكتمل</Button>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Input 
              type="date" 
              value={formattedDate}
              onChange={(e) => setSelectedDate(new Date(e.target.value))}
              className="w-full md:w-[200px] h-10 rounded-xl"
            />
            {formattedDate !== format(new Date(), 'yyyy-MM-dd') && (
              <Button onClick={() => setSelectedDate(new Date())} variant="ghost" size="sm">اليوم</Button>
            )}
          </div>
        </section>

        {/* Bookings List */}
        <section>
          {bookingsLoading ? (
            <div className="flex justify-center py-20 text-primary">
              <Loader2 className="w-10 h-10 animate-spin" />
            </div>
          ) : !bookings || bookings.length === 0 ? (
            <div className="text-center py-20 bg-card rounded-2xl border border-border border-dashed">
              <Calendar className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white mb-2">لا توجد حجوزات</h3>
              <p className="text-muted-foreground">لم يتم العثور على حجوزات في هذا اليوم.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {bookings.map((booking) => (
                <Card key={booking.id} className="overflow-hidden transition-all hover:border-primary/50">
                  <div className="flex flex-col md:flex-row">
                    
                    {/* Time Column */}
                    <div className="bg-secondary/50 p-6 flex md:flex-col items-center justify-between md:justify-center md:w-40 border-b md:border-b-0 md:border-l border-border">
                      <div className="text-center">
                        <span className="block text-3xl font-extrabold text-white tracking-tight">{booking.timeSlot}</span>
                      </div>
                      <div className="md:mt-4">
                        {getStatusBadge(booking.status)}
                      </div>
                    </div>

                    {/* Content */}
                    <CardContent className="p-6 flex-1 flex flex-col justify-center">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="text-xl font-bold text-white mb-1">{booking.customerName}</h3>
                          <a href={`tel:${booking.customerPhone}`} className="text-primary font-mono text-sm hover:underline" dir="ltr">
                            {booking.customerPhone}
                          </a>
                        </div>
                        <div className="text-left">
                          <Badge variant="outline" className="bg-background border-border text-foreground">
                            {booking.serviceNameAr}
                          </Badge>
                        </div>
                      </div>

                      {booking.notes && (
                        <div className="bg-background p-3 rounded-lg text-sm text-muted-foreground mb-4 border border-border">
                          <span className="font-bold text-white mr-1">ملاحظة:</span> 
                          {booking.notes}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2 mt-auto pt-4 border-t border-border">
                        {booking.status === 'pending' && (
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700 text-white"
                            onClick={() => handleStatusChange(booking.id, 'confirmed')}
                          >
                            <CheckCircle className="w-4 h-4 ml-2" />
                            تأكيد
                          </Button>
                        )}
                        
                        {booking.status === 'confirmed' && (
                          <Button 
                            size="sm" 
                            variant="secondary"
                            onClick={() => handleStatusChange(booking.id, 'completed')}
                          >
                            <CheckCircle className="w-4 h-4 ml-2" />
                            إكمال
                          </Button>
                        )}

                        {(booking.status === 'pending' || booking.status === 'confirmed') && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="border-red-500/50 text-red-500 hover:bg-red-500/10 hover:text-red-500"
                            onClick={() => handleStatusChange(booking.id, 'cancelled')}
                          >
                            <XCircle className="w-4 h-4 ml-2" />
                            إلغاء
                          </Button>
                        )}

                        <div className="flex-1"></div>

                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="text-muted-foreground hover:text-red-500 hover:bg-red-500/10"
                          onClick={() => handleDelete(booking.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
