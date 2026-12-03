export interface Article {
  id: string;
  title: string;
  category: string;
  readTime: string;
  image: string;
  excerpt: string;
  date: string;
  content?: string;
}

export const articles: Article[] = [
  {
    id: "1",
    title: "Xu hướng thiết kế UI/UX nổi bật trong năm 2024",
    category: "Design Trends",
    readTime: "5 phút đọc",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80",
    excerpt: "Khám phá những xu hướng thiết kế giao diện người dùng định hình tương lai của trải nghiệm số.",
    date: "15 Thg 5, 2024",
    content: "Thiết kế số đang chuyển dịch về những hệ thống linh hoạt, dễ mở rộng và giàu tính biểu đạt. Trong bài viết này, chúng ta cùng nhìn lại các xu hướng nổi bật và cách áp dụng chúng vào quy trình thực tế."
  },
  {
    id: "2",
    title: "Sức mạnh của 3D trong thiết kế Web hiện đại",
    category: "Web Design",
    readTime: "7 phút đọc",
    image: "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=800&q=80",
    excerpt: "Tích hợp 3D assets vào website không chỉ tăng tính thẩm mỹ mà còn cải thiện tương tác người dùng.",
    date: "02 Thg 6, 2024",
    content: "3D giúp các sản phẩm số tạo ra chiều sâu và cảm giác khám phá. Từ hero tương tác đến các chi tiết nhỏ trong UI, tài nguyên 3D phù hợp có thể nâng cao trải nghiệm mà không làm chậm sản phẩm."
  },
  {
    id: "3",
    title: "Tối ưu hóa quy trình với Design System",
    category: "Workflow",
    readTime: "10 phút đọc",
    image: "https://images.unsplash.com/photo-1542744094-3a31f272c490?w=800&q=80",
    excerpt: "Cách xây dựng và duy trì một hệ thống thiết kế nhất quán cho đội ngũ của bạn.",
    date: "20 Thg 6, 2024",
    content: "Một design system tốt không chỉ là thư viện component. Đó là ngôn ngữ chung giúp đội ngũ đưa ra quyết định nhanh hơn, nhất quán hơn và tự tin hơn."
  },
  {
    id: "4",
    title: "Nghệ thuật Typography trong Branding",
    category: "Typography",
    readTime: "6 phút đọc",
    image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80",
    excerpt: "Lựa chọn font chữ phù hợp có thể tạo nên sự khác biệt lớn trong nhận diện thương hiệu.",
    date: "10 Thg 7, 2024",
    content: "Typography là một trong những tín hiệu đầu tiên người dùng cảm nhận về thương hiệu. Bài viết phân tích cách chọn kiểu chữ, nhịp điệu và độ tương phản để tạo ra nhận diện bền vững."
  }
];
