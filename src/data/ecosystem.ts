export interface EcosystemModule {
  id: string;
  title: string;
  description: string;
  icon: string; // emoji
  stats: string;
  image: string;
}

export interface SoftwareNode {
  id: string;
  name: string;
  icon: string;
  color: string;
  categories: string[];
  formats: string[];
  plugins: string[];
  templates: string[];
  x: number;
  y: number;
}

export const ecosystemModules: EcosystemModule[] = [
  {
    id: "ui-ux",
    title: "Giao diện & Trải nghiệm",
    description: "Hàng ngàn component tối ưu cho thiết kế web và app.",
    icon: "🎨",
    stats: "5000+ Assets",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80"
  },
  {
    id: "3d-motion",
    title: "3D & Chuyển động",
    description: "Mô hình 3D đa dạng cùng hiệu ứng mượt mà.",
    icon: "🧊",
    stats: "2000+ Assets",
    image: "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=800&q=80"
  },
  {
    id: "mockups",
    title: "Mockups Sản Phẩm",
    description: "Trình bày thiết kế với độ chân thực cao nhất.",
    icon: "📱",
    stats: "1500+ Assets",
    image: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80"
  },
  {
    id: "typography",
    title: "Kiểu Chữ",
    description: "Font chữ độc quyền cho mọi phong cách.",
    icon: "Aa",
    stats: "800+ Fonts",
    image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&q=80"
  },
  {
    id: "templates",
    title: "Bản mẫu & Hệ thống",
    description: "Bộ template tiết kiệm thời gian cho dự án.",
    icon: "📄",
    stats: "1200+ Kits",
    image: "https://images.unsplash.com/photo-1542744094-3a31f272c490?w=800&q=80"
  },
  {
    id: "graphics",
    title: "Đồ họa Vector",
    description: "Icon, hình minh họa sắc nét đến từng pixel.",
    icon: "✒️",
    stats: "10000+ Vectors",
    image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80"
  }
];

export const softwareNodes: SoftwareNode[] = [
  {
    id: "figma",
    name: "Figma",
    icon: "figma", 
    color: "#F24E1E",
    categories: ["UI Kit", "Wireframes", "Icons", "Mockups", "Templates"],
    formats: [".fig", ".jam"],
    plugins: ["DesignVault Sync", "Asset Exporter"],
    templates: ["1200+ Templates"],
    x: 50,
    y: 20
  },
  {
    id: "blender",
    name: "Blender",
    icon: "blender",
    color: "#E87D0D",
    categories: ["3D Models", "Materials", "Animations"],
    formats: [".blend", ".obj", ".fbx"],
    plugins: ["Material Importer"],
    templates: ["500+ Scenes"],
    x: 80,
    y: 50
  },
  {
    id: "c4d",
    name: "Cinema 4D",
    icon: "c4d",
    color: "#00005F",
    categories: ["3D Assets", "Motion Graphics"],
    formats: [".c4d", ".obj"],
    plugins: ["Asset Browser Pack"],
    templates: ["300+ Setups"],
    x: 70,
    y: 80
  },
  {
    id: "ae",
    name: "After Effects",
    icon: "ae",
    color: "#9999FF",
    categories: ["Motion", "Typography", "VFX"],
    formats: [".aep", ".mogrt"],
    plugins: ["Vault Script"],
    templates: ["800+ Comps"],
    x: 20,
    y: 70
  },
  {
    id: "react",
    name: "React",
    icon: "react",
    color: "#61DAFB",
    categories: ["Code Components", "UI Systems"],
    formats: [".tsx", ".jsx"],
    plugins: ["NPM Packages"],
    templates: ["200+ Components"],
    x: 30,
    y: 30
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    icon: "tailwind",
    color: "#38B2AC",
    categories: ["UI Kits", "Themes"],
    formats: [".css", ".config.js"],
    plugins: ["Preset Configs"],
    templates: ["150+ Themes"],
    x: 40,
    y: 50
  },
  {
    id: "threejs",
    name: "Three.js",
    icon: "threejs",
    color: "#000000",
    categories: ["WebGL", "3D Web"],
    formats: [".js", ".gltf"],
    plugins: ["Scene Helpers"],
    templates: ["50+ Examples"],
    x: 60,
    y: 40
  }
];
