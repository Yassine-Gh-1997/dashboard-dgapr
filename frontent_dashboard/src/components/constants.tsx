// app/dashboard/constants.tsx

import { Users, UserCheck, UserX, UserPlus, Shield, Flag, BookOpen, AlertTriangle ,Gauge} from "lucide-react";
import React from "react";

export const LABEL_ICONS: Record<string, React.ReactNode> = {
  "المتواجدين داخل المؤسسات": <Users className="w-5 h-5 text-gray-800" />,
  "المتواجدين خارج المؤسسات-التحويل": <UserCheck className="w-5 h-5 text-gray-800" />,
  "العدد الإجمالي للمحبوسين": <UserPlus className="w-5 h-5 text-gray-800" />,
  "نسبة الإكتضاض": <Gauge className="w-5 h-5 text-gray-800" />,
  "المودعين خلال السنة الحالية": <UserPlus className="w-5 h-5 text-gray-800" />,
  "المودعات من الجهات العسكرية": <Shield className="w-5 h-5 text-gray-800" />,
  "المفرج عنهم خلال السنة الحالية": <UserX className="w-5 h-5 text-gray-800" />,
  "الفارق بين الإيداع و الإفراج": <UserCheck className="w-5 h-5 text-gray-800" />,
  "رجال": <UserCheck className="w-5 h-5 text-gray-800" />,
  "نساء": <UserX className="w-5 h-5 text-gray-800" />,
  "الأحداث": <UserPlus className="w-5 h-5 text-gray-800" />,
  "أحداث ذكور": <UserCheck className="w-5 h-5 text-gray-800" />,
  "أحداث إناث": <UserX className="w-5 h-5 text-gray-800" />,
  "متهمين": <BookOpen className="w-5 h-5 text-gray-800" />,
  "حكم غير نهائي": <BookOpen className="w-5 h-5 text-gray-800" />,
  "حكم نهائي": <BookOpen className="w-5 h-5 text-gray-800" />,
  "الجزائر": <Flag className="w-5 h-5 text-gray-800" />,
  "أجانب": <Flag className="w-5 h-5 text-gray-800" />,
  "قضايا عادية": <BookOpen className="w-5 h-5 text-gray-800" />,
  "قضايا التخريب و الارهاب": <Shield className="w-5 h-5 text-gray-800" />,
  "بدون صورة": <AlertTriangle className="w-5 h-5 text-gray-800" />,
  "بدون نوع قضية": <AlertTriangle className="w-5 h-5 text-gray-800" />,
  "بدون جنسية": <AlertTriangle className="w-5 h-5 text-gray-800" />,
  "لم يصنف": <AlertTriangle className="w-5 h-5 text-gray-800" />,
  "البالغين سن الرشد اليوم": <UserCheck className="w-5 h-5 text-gray-800" />,
  "خطأ في هوية المحبوس": <UserCheck className="w-5 h-5 text-gray-800" />,
};
