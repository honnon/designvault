export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  company: string;
  avatar: string;
  purchasedAsset: string;
  rating: number;
}

export const testimonials: Testimonial[] = [
  {
    id: "t1",
    quote: "Các bộ UI Kit từ DesignVault đã giúp team chúng tôi tiết kiệm hàng tuần liền trong việc xây dựng design system. Chất lượng component thực sự ấn tượng.",
    name: "Minh Trần",
    role: "Lead Product Designer",
    company: "TechNova Studio",
    avatar: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=200&q=80",
    purchasedAsset: "System UI Kit Pro",
    rating: 5
  },
  {
    id: "t2",
    quote: "Tài nguyên 3D ở đây có độ chi tiết tuyệt vời. Tôi dùng chúng cho các project của agency và khách hàng luôn phản hồi rất tích cực về mặt visual.",
    name: "Lan Nguyễn",
    role: "Art Director",
    company: "CreativeMind Agency",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
    purchasedAsset: "3D Abstract Dynamics System",
    rating: 5
  },
  {
    id: "t3",
    quote: "Quá trình mua và tải file rất mượt mà. File được tổ chức cực kỳ gọn gàng, naming convention rõ ràng, dễ dàng tùy chỉnh ngay lập tức.",
    name: "Hoàng Lê",
    role: "UX/UI Designer",
    company: "PixelPerfect",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
    purchasedAsset: "Admin Dashboard Kit",
    rating: 5
  },
  {
    id: "t4",
    quote: "Bộ mockup thiết bị siêu chân thực này đã nâng tầm các buổi thuyết trình thiết kế của tôi lên một đẳng cấp mới. Khách hàng dễ hình dung sản phẩm hơn rất nhiều.",
    name: "Thảo Phạm",
    role: "Senior Graphic Designer",
    company: "BrandBoost",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80",
    purchasedAsset: "Studio Ultra-Real Mockups",
    rating: 4.5
  },
  {
    id: "t5",
    quote: "Đội ngũ hỗ trợ của DesignVault rất nhiệt tình. Các bản cập nhật asset luôn mang lại giá trị mới. Một khoản đầu tư vô cùng xứng đáng.",
    name: "Đức Vũ",
    role: "Founder & Creative Director",
    company: "Vu Studio",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80",
    purchasedAsset: "Enterprise Design System",
    rating: 5
  }
];
