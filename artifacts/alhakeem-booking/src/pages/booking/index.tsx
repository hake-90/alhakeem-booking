import { Scissors, Sparkles, Crown, Droplets, CheckCircle, Clock, Calendar, User, Phone, ChevronRight } from "lucide-react";
import { format, addDays } from "date-fns";
import { ar } from "date-fns/locale";
import { useState } from "react";
import { useListServices, useGetAvailableSlots, useCreateBooking } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const ICONS: Record<string, React.ReactNode> = {
  "حلاقة": <Scissors className="w-8 h-8" />,
  "سنفرة": <Droplets className="w-8 h-8" />,
  "عريس": <Crown className="w-8 h-8 text-primary" />,
  "تنظيف بشرة": <Sparkles className="w-8 h-8" />
};

function getIcon(name: string) {
  for (const key in ICONS) {
    if (name.includes(key)) return ICONS[key];
  }
  return <Scissors className="w-8 h-8" />;
}

export default function BookingPage() {
  const [step, setStep] = useState(1);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    notes: ""
  });

  const { data: services, isLoading: servicesLoading } = useListServices();
  
  const formattedDate = format(selectedDate, 'yyyy-MM-dd');
  
  const { data: slots, isLoading: slotsLoading } = useGetAvailableSlots(
    { date: formattedDate, serviceId: selectedServiceId! },
    { query: { enabled: !!selectedServiceId && !!formattedDate, queryKey: ['slots', formattedDate, selectedServiceId] } }
  );

  const createBooking = useCreateBooking();

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const selectedService = services?.find(s => s.id === selectedServiceId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServiceId || !selectedTime) return;

    createBooking.mutate({
      data: {
        customerName: formData.name,
        customerPhone: formData.phone,
        serviceId: selectedServiceId,
        date: formattedDate,
        timeSlot: selectedTime,
        notes: formData.notes
      }
    }, {
      onSuccess: () => {
        setStep(5); // Success step
      }
    });
  };

  const today = new Date();
  const dates = Array.from({ length: 14 }).map((_, i) => addDays(today, i));

  return (
    <div dir="rtl" className="min-h-[100dvh] bg-background text-foreground pb-20">
      {/* Header */}
      <header className="pt-12 pb-6 px-6 text-center border-b border-border bg-card">
        <h1 className="text-3xl font-extrabold text-primary mb-2">صالون الحكيم</h1>
        <p className="text-muted-foreground font-medium text-sm tracking-wide">للحلاقة الرجالية الفاخرة</p>
      </header>

      <main className="max-w-md mx-auto px-4 mt-8">
        
        {/* Step 1: Services */}
        {step === 1 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-2xl font-bold mb-6 text-white">اختر الخدمة</h2>
            
            {servicesLoading ? (
              <div className="space-y-4">
                {[1,2,3].map(i => (
                  <div key={i} className="h-28 bg-muted rounded-xl animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {services?.map(service => (
                  <button
                    key={service.id}
                    onClick={() => {
                      setSelectedServiceId(service.id);
                      handleNext();
                    }}
                    className="w-full text-right"
                  >
                    <Card className={`transition-all duration-300 border-2 ${selectedServiceId === service.id ? 'border-primary bg-primary/5' : 'border-card-border hover:border-primary/50 hover:bg-white/5'}`}>
                      <CardContent className="p-5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-primary/80 shrink-0">
                            {getIcon(service.nameAr)}
                          </div>
                          <div>
                            <h3 className="font-bold text-lg text-white mb-1">{service.nameAr}</h3>
                            <div className="flex items-center text-sm text-muted-foreground gap-3">
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {service.duration} دقيقة</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-primary font-bold text-xl whitespace-nowrap">
                          {service.price} ر.س
                        </div>
                      </CardContent>
                    </Card>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Date & Time */}
        {step === 2 && selectedService && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <button onClick={handleBack} className="flex items-center text-muted-foreground mb-6 hover:text-primary transition-colors">
              <ChevronRight className="w-5 h-5 ml-1" />
              <span>العودة للخدمات</span>
            </button>
            
            <h2 className="text-2xl font-bold mb-6 text-white">متى تفضل زيارتنا؟</h2>

            <div className="mb-8">
              <Label className="mb-3 text-lg">اختر اليوم</Label>
              <div className="flex gap-3 overflow-x-auto pb-4 pt-1 px-1 snap-x scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
                {dates.map((date, i) => {
                  const isSelected = format(date, 'yyyy-MM-dd') === formattedDate;
                  return (
                    <button
                      key={i}
                      onClick={() => {
                        setSelectedDate(date);
                        setSelectedTime(null);
                      }}
                      className={`snap-center shrink-0 flex flex-col items-center justify-center w-20 h-24 rounded-2xl border-2 transition-all ${
                        isSelected 
                          ? 'border-primary bg-primary text-primary-foreground' 
                          : 'border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-white'
                      }`}
                    >
                      <span className="text-sm font-medium mb-1">{format(date, 'EEEE', { locale: ar })}</span>
                      <span className="text-2xl font-bold">{format(date, 'd')}</span>
                      <span className="text-xs">{format(date, 'MMM', { locale: ar })}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label className="mb-4 text-lg">اختر الوقت</Label>
              {slotsLoading ? (
                <div className="grid grid-cols-3 gap-3">
                  {[1,2,3,4,5,6].map(i => <div key={i} className="h-12 bg-muted rounded-xl animate-pulse" />)}
                </div>
              ) : slots?.length === 0 ? (
                <div className="text-center py-8 bg-card rounded-xl border border-border">
                  <p className="text-muted-foreground">عذراً، لا توجد مواعيد متاحة في هذا اليوم.</p>
                  <p className="text-sm text-primary mt-2">يرجى اختيار يوم آخر.</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {slots?.map((slot, i) => (
                    <button
                      key={i}
                      disabled={!slot.available}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`h-12 rounded-xl border-2 font-bold transition-all text-sm flex items-center justify-center ${
                        !slot.available
                          ? 'opacity-40 border-border bg-transparent cursor-not-allowed text-muted-foreground line-through'
                          : selectedTime === slot.time
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card text-foreground hover:border-primary/50'
                      }`}
                    >
                      {slot.time}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-10">
              <Button 
                onClick={handleNext} 
                disabled={!selectedTime} 
                className="w-full h-14 text-lg rounded-xl shadow-[0_0_20px_rgba(212,175,55,0.2)]"
              >
                متابعة الحجز
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Details Form */}
        {step === 3 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <button onClick={handleBack} className="flex items-center text-muted-foreground mb-6 hover:text-primary transition-colors">
              <ChevronRight className="w-5 h-5 ml-1" />
              <span>العودة للوقت</span>
            </button>
            
            <h2 className="text-2xl font-bold mb-2 text-white">تفاصيل الحجز</h2>
            <p className="text-muted-foreground mb-6">يرجى إدخال بياناتك لتأكيد الموعد</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-base text-muted-foreground font-medium">الاسم الكريم</Label>
                <div className="relative">
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input 
                    id="name" 
                    required 
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    placeholder="مثال: أحمد محمد" 
                    className="pl-4 pr-12 h-14 text-base rounded-xl border-2 focus:border-primary" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-base text-muted-foreground font-medium">رقم الجوال</Label>
                <div className="relative">
                  <Phone className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input 
                    id="phone" 
                    required 
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                    placeholder="05X XXX XXXX" 
                    type="tel"
                    className="pl-4 pr-12 h-14 text-base rounded-xl border-2 focus:border-primary text-left" 
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes" className="text-base text-muted-foreground font-medium">ملاحظات (اختياري)</Label>
                <Textarea 
                  id="notes" 
                  value={formData.notes}
                  onChange={e => setFormData({...formData, notes: e.target.value})}
                  placeholder="أي طلبات خاصة للحلاق..." 
                  className="rounded-xl border-2 focus:border-primary min-h-[100px] resize-none" 
                />
              </div>

              <div className="mt-8 bg-card border border-border p-5 rounded-xl">
                <h4 className="font-bold text-white mb-4 border-b border-border pb-3">ملخص الحجز</h4>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">الخدمة:</span>
                    <span className="font-bold text-white">{selectedService?.nameAr}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">الوقت:</span>
                    <span className="font-bold text-white">{format(selectedDate, 'EEEE d MMM', { locale: ar })} - {selectedTime}</span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-border mt-3">
                    <span className="text-muted-foreground">الإجمالي:</span>
                    <span className="font-bold text-primary text-lg">{selectedService?.price} ر.س</span>
                  </div>
                </div>
              </div>

              <Button 
                type="submit" 
                disabled={createBooking.isPending || !formData.name || formData.phone.length < 9}
                className="w-full h-14 text-lg rounded-xl mt-6 shadow-[0_0_20px_rgba(212,175,55,0.2)]"
              >
                {createBooking.isPending ? 'جاري التأكيد...' : 'تأكيد الحجز'}
              </Button>
            </form>
          </div>
        )}

        {/* Step 4: Success */}
        {step === 5 && (
          <div className="animate-in zoom-in-95 fade-in duration-500 flex flex-col items-center justify-center text-center py-10">
            <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-6 text-primary border-2 border-primary">
              <CheckCircle className="w-12 h-12" />
            </div>
            
            <h2 className="text-3xl font-extrabold mb-3 text-white">تم تأكيد حجزك!</h2>
            <p className="text-muted-foreground mb-8 text-lg">بانتظارك يا {formData.name} في الموعد المحدد.</p>
            
            <Card className="w-full text-right border-primary/30 bg-card overflow-hidden">
              <div className="bg-primary/10 py-3 px-5 border-b border-primary/20 flex justify-between items-center">
                <span className="text-primary font-bold">رقم الحجز</span>
                <span className="text-white font-mono tracking-wider">#{(Math.random() * 10000).toFixed(0).padStart(4, '0')}</span>
              </div>
              <CardContent className="p-6 space-y-4">
                <div className="flex items-start gap-4">
                  <div className="bg-secondary p-3 rounded-lg text-primary">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">التاريخ</p>
                    <p className="font-bold text-white text-lg">{format(selectedDate, 'EEEE، d MMMM yyyy', { locale: ar })}</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="bg-secondary p-3 rounded-lg text-primary">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">الوقت</p>
                    <p className="font-bold text-white text-lg">{selectedTime}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="bg-secondary p-3 rounded-lg text-primary">
                    {getIcon(selectedService?.nameAr || '')}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">الخدمة</p>
                    <p className="font-bold text-white text-lg">{selectedService?.nameAr}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Button 
              onClick={() => {
                setStep(1);
                setFormData({ name: "", phone: "", notes: "" });
                setSelectedServiceId(null);
                setSelectedTime(null);
                setSelectedDate(new Date());
              }} 
              variant="outline" 
              className="mt-8 w-full h-14 rounded-xl"
            >
              حجز جديد
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
