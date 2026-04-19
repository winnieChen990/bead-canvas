import { Link } from "react-router-dom";
import AppHeader from "@/components/AppHeader";
import FeatureCard from "@/components/FeatureCard";
import BottomAction from "@/components/BottomAction";
import { Camera, Grid3X3, Palette, User, Smartphone, Layers } from "lucide-react";
import heroImg from "@/assets/hero-illustration.jpg";
import { useNavigate } from "react-router-dom";

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      <AppHeader />

      {/* Hero */}
      <section className="px-4 pt-6 pb-4">
        <h2 className="text-2xl font-extrabold text-foreground leading-tight mb-2">
          上传照片，<br />一键生成拼豆图纸
        </h2>
        <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
          支持原图 / Q版模式，自动标注色号与材料统计
        </p>

        <div className="rounded-2xl overflow-hidden border bg-card shadow-sm mb-6">
          <img
            src={heroImg}
            alt="原图转换为拼豆图纸示意"
            width={800}
            height={512}
            className="w-full h-auto"
          />
          <div className="px-4 py-3 flex items-center justify-between text-xs text-muted-foreground">
            <span>原图</span>
            <span>→</span>
            <span>像素化</span>
            <span>→</span>
            <span>拼豆图纸</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-4 space-y-3 mb-8">
        <FeatureCard
          icon={<Camera className="w-6 h-6 text-primary" />}
          title="照片转图纸"
          description="上传任意照片，自动转换为 52×52 拼豆图纸"
        />
        <FeatureCard
          icon={<User className="w-6 h-6 text-pixel" />}
          title="Q版像素小人"
          description="智能去除背景，生成像素风格Q版形象"
        />
        <FeatureCard
          icon={<Palette className="w-6 h-6 text-secondary" />}
          title="自动色号统计"
          description="匹配多品牌色库，自动标注色号与用量"
        />
      </section>

      {/* Tips */}
      <section className="px-4 mb-8">
        <div className="bg-muted rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center gap-2.5 text-sm text-foreground">
            <Smartphone className="w-4 h-4 text-muted-foreground shrink-0" />
            <span>支持手机端直接使用</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-foreground">
            <Layers className="w-4 h-4 text-muted-foreground shrink-0" />
            <span>支持 Mard / Perler / Hama 等多色库</span>
          </div>
          <div className="flex items-center gap-2.5 text-sm text-foreground">
            <Grid3X3 className="w-4 h-4 text-muted-foreground shrink-0" />
            <span>单主体优先，效果更稳定</span>
          </div>
        </div>
      </section>

      <BottomAction onClick={() => navigate("/create")}>
        开始制作
      </BottomAction>
    </div>
  );
};

export default Home;
