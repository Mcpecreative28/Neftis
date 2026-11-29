"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import ToolsLibrary from "@/components/tools/tools-library";
import AIWorkspace from "@/components/ai/ai-workspace";
import { authClient } from "@/lib/auth/client";
import { motion } from "motion/react";
import { NeftisMascot, type NeftisPose } from "@/components/neftis-mascot";

type PageKey = "home" | "ai" | "tools" | "community" | "learn" | "games" | "achievements" | "services";

const mascotPoseByPage: Record<PageKey, NeftisPose> = {
  home: "wave", ai: "work", tools: "crystal", community: "wave",
  learn: "book", games: "cheer", achievements: "think", services: "shy",
};
const navPrimary: { id: PageKey; label: string; icon: string; isNew?: boolean }[] = [
  { id: "home", label: "Beranda", icon: "◫" },
  { id: "ai", label: "Neftis AI", icon: "✳", isNew: true },
  { id: "tools", label: "Pustaka alat", icon: "⌘" },
  { id: "community", label: "Komunitas", icon: "◎" },
  { id: "learn", label: "Ruang belajar", icon: "▤" },
  { id: "games", label: "Permainan", icon: "◇" },
];
const navPersonal: { id: PageKey; label: string; icon: string }[] = [
  { id: "achievements", label: "Pencapaian", icon: "✧" },
  { id: "services", label: "Layanan", icon: "↗" },
];
const spaces = [
  { id: "ai" as const, no: "01", tag: "PIKIR", title: "Neftis AI", desc: "Tempat merangkai pertanyaan, tulisan, dan gagasan.", icon: "✳", tone: "feature-ai" },
  { id: "tools" as const, no: "02", tag: "BUAT", title: "Pustaka alat", desc: "Alat sederhana untuk pekerjaan sehari-hari.", icon: "⌘", tone: "feature-tools" },
  { id: "community" as const, no: "03", tag: "BAGI", title: "Komunitas", desc: "Berbagi cerita, pertanyaan, dan temuan.", icon: "◎", tone: "feature-community" },
  { id: "learn" as const, no: "04", tag: "GROW", title: "Ruang belajar", desc: "Catatan dan panduan yang bisa kamu simpan.", icon: "▤", tone: "feature-learn" },
];
const pageTitles: Record<PageKey, string> = {
  home: "Overview", ai: "Neftis AI", tools: "Tools library", community: "Community",
  learn: "Knowledge room", games: "Arcade", achievements: "Achievements", services: "Services",
};


type LocaleCode = "id"|"en"|"zh"|"ja"|"ko"|"es"|"pt"|"fr"|"de"|"hi"|"ru"|"tr"|"th"|"vi";
const languages: {code: LocaleCode; name: string; native: string}[] = [
  {code:"id",name:"Indonesian",native:"Bahasa Indonesia"},{code:"en",name:"English",native:"English"},{code:"zh",name:"Chinese",native:"中文"},
  {code:"ja",name:"Japanese",native:"日本語"},{code:"ko",name:"Korean",native:"한국어"},
  {code:"es",name:"Spanish",native:"Español"},{code:"pt",name:"Portuguese",native:"Português"},
  {code:"fr",name:"French",native:"Français"},{code:"de",name:"German",native:"Deutsch"},
  {code:"hi",name:"Hindi",native:"हिन्दी"},{code:"ru",name:"Russian",native:"Русский"},
  {code:"tr",name:"Turkish",native:"Türkçe"},{code:"th",name:"Thai",native:"ไทย"},
  {code:"vi",name:"Vietnamese",native:"Tiếng Việt"}
];
const translations: Record<LocaleCode, Record<string,string>> = {
 id:{overview:"Ringkasan",ai:"Neftis AI",tools:"Pustaka alat",community:"Komunitas",learn:"Pengetahuan",games:"Arkade",achievements:"Pencapaian",services:"Layanan",workspace:"RUANG KERJA",yourSpace:"RUANG KAMU",search:"Cari ruang atau topik",signIn:"Masuk",openAI:"Mulai ngobrol",explore:"Lihat alat",commons:"RUANG BERSAMA",begin:"Mulai dari sini"},
 en:{overview:"Overview",ai:"Neftis AI",tools:"Tools library",community:"Community",learn:"Knowledge",games:"Arcade",achievements:"Achievements",services:"Services",workspace:"WORKSPACE",yourSpace:"YOUR SPACE",search:"Search anything",signIn:"Sign in",openAI:"Open Neftis AI",explore:"Explore tools",commons:"THE COMMONS",begin:"A place to begin"},
 zh:{overview:"概览",ai:"Neftis 人工智能",tools:"工具库",community:"社区",learn:"知识",games:"游戏",achievements:"成就",services:"服务",workspace:"工作区",yourSpace:"你的空间",search:"搜索任何内容",signIn:"登录",openAI:"打开 Neftis AI",explore:"探索工具",commons:"共享空间",begin:"从这里开始"},
 ja:{overview:"概要",ai:"Neftis AI",tools:"ツールライブラリ",community:"コミュニティ",learn:"ナレッジ",games:"アーケード",achievements:"実績",services:"サービス",workspace:"ワークスペース",yourSpace:"あなたのスペース",search:"何でも検索",signIn:"ログイン",openAI:"Neftis AIを開く",explore:"ツールを見る",commons:"共有スペース",begin:"ここから始める"},
 ko:{overview:"개요",ai:"Neftis AI",tools:"도구 라이브러리",community:"커뮤니티",learn:"지식",games:"아케이드",achievements:"업적",services:"서비스",workspace:"워크스페이스",yourSpace:"내 공간",search:"무엇이든 검색",signIn:"로그인",openAI:"Neftis AI 열기",explore:"도구 둘러보기",commons:"공유 공간",begin:"시작하기"},
 es:{overview:"Resumen",ai:"Neftis AI",tools:"Biblioteca de herramientas",community:"Comunidad",learn:"Conocimiento",games:"Arcade",achievements:"Logros",services:"Servicios",workspace:"ESPACIO DE TRABAJO",yourSpace:"TU ESPACIO",search:"Buscar",signIn:"Iniciar sesión",openAI:"Abrir Neftis AI",explore:"Explorar herramientas",commons:"ESPACIO COMÚN",begin:"Un lugar para empezar"},
 pt:{overview:"Visão geral",ai:"Neftis AI",tools:"Biblioteca de ferramentas",community:"Comunidade",learn:"Conhecimento",games:"Arcade",achievements:"Conquistas",services:"Serviços",workspace:"ESPAÇO DE TRABALHO",yourSpace:"SEU ESPAÇO",search:"Pesquisar",signIn:"Entrar",openAI:"Abrir Neftis AI",explore:"Explorar ferramentas",commons:"ESPAÇO COMUM",begin:"Um lugar para começar"},
 fr:{overview:"Aperçu",ai:"Neftis AI",tools:"Bibliothèque d’outils",community:"Communauté",learn:"Connaissances",games:"Arcade",achievements:"Réussites",services:"Services",workspace:"ESPACE DE TRAVAIL",yourSpace:"VOTRE ESPACE",search:"Tout rechercher",signIn:"Connexion",openAI:"Ouvrir Neftis AI",explore:"Explorer les outils",commons:"ESPACE COMMUN",begin:"Un lieu pour commencer"},
 de:{overview:"Übersicht",ai:"Neftis AI",tools:"Werkzeugbibliothek",community:"Community",learn:"Wissen",games:"Arcade",achievements:"Erfolge",services:"Dienste",workspace:"ARBEITSBEREICH",yourSpace:"DEIN BEREICH",search:"Alles durchsuchen",signIn:"Anmelden",openAI:"Neftis AI öffnen",explore:"Tools entdecken",commons:"GEMEINSCHAFT",begin:"Ein Ort zum Starten"},
 hi:{overview:"अवलोकन",ai:"Neftis AI",tools:"टूल लाइब्रेरी",community:"समुदाय",learn:"ज्ञान",games:"आर्केड",achievements:"उपलब्धियाँ",services:"सेवाएँ",workspace:"कार्यस्थान",yourSpace:"आपकी जगह",search:"कुछ भी खोजें",signIn:"साइन इन",openAI:"Neftis AI खोलें",explore:"टूल देखें",commons:"साझा स्थान",begin:"शुरू करने की जगह"},
 ru:{overview:"Обзор",ai:"Neftis AI",tools:"Библиотека инструментов",community:"Сообщество",learn:"Знания",games:"Аркада",achievements:"Достижения",services:"Сервисы",workspace:"РАБОЧЕЕ ПРОСТРАНСТВО",yourSpace:"ВАШЕ ПРОСТРАНСТВО",search:"Поиск",signIn:"Войти",openAI:"Открыть Neftis AI",explore:"Изучить инструменты",commons:"ОБЩЕЕ ПРОСТРАНСТВО",begin:"Место для начала"},
 tr:{overview:"Genel bakış",ai:"Neftis AI",tools:"Araç kütüphanesi",community:"Topluluk",learn:"Bilgi",games:"Oyunlar",achievements:"Başarılar",services:"Hizmetler",workspace:"ÇALIŞMA ALANI",yourSpace:"ALANINIZ",search:"Her şeyi ara",signIn:"Giriş yap",openAI:"Neftis AI'ı aç",explore:"Araçları keşfet",commons:"ORTAK ALAN",begin:"Başlamak için bir yer"},
 th:{overview:"ภาพรวม",ai:"Neftis AI",tools:"คลังเครื่องมือ",community:"ชุมชน",learn:"ความรู้",games:"เกม",achievements:"ความสำเร็จ",services:"บริการ",workspace:"พื้นที่ทำงาน",yourSpace:"พื้นที่ของคุณ",search:"ค้นหาทุกอย่าง",signIn:"เข้าสู่ระบบ",openAI:"เปิด Neftis AI",explore:"สำรวจเครื่องมือ",commons:"พื้นที่ส่วนรวม",begin:"เริ่มต้นที่นี่"},
 vi:{overview:"Tổng quan",ai:"Neftis AI",tools:"Thư viện công cụ",community:"Cộng đồng",learn:"Kiến thức",games:"Trò chơi",achievements:"Thành tựu",services:"Dịch vụ",workspace:"KHÔNG GIAN LÀM VIỆC",yourSpace:"KHÔNG GIAN CỦA BẠN",search:"Tìm kiếm",signIn:"Đăng nhập",openAI:"Mở Neftis AI",explore:"Khám phá công cụ",commons:"KHÔNG GIAN CHUNG",begin:"Nơi để bắt đầu"}
};
const themes = [
 ["midnight","Moonlit Dream","#0b1028","#a9bcff"],
 ["moonlight","Moonlit Window","#14234b","#c4d0ff"],
 ["wisteria","Wisteria Garden","#171536","#c1a9ed"],
 ["deepsea","Crystal Lake","#0a2038","#8fb8d8"],
 ["dusk","Twilight Library","#211934","#d2a9c5"],
] as const;

const wallpaperScenes: Record<string, string> = {
  midnight: "radial-gradient(ellipse at 78% 10%, rgba(143,169,255,.25), transparent 34%), radial-gradient(ellipse at 12% 72%, rgba(91,111,190,.2), transparent 35%), linear-gradient(145deg,#0b1028 0%,#111b3c 52%,#080e25 100%)",
  moonlight: "linear-gradient(90deg,transparent 49.7%,rgba(198,215,255,.08) 50%,transparent 50.3%), linear-gradient(0deg,transparent 49.7%,rgba(198,215,255,.07) 50%,transparent 50.3%), radial-gradient(ellipse at 78% 18%,rgba(178,198,255,.28),transparent 34%), linear-gradient(145deg,#14234b 0%,#0b1431 56%,#080f27 100%)",
  wisteria: "radial-gradient(ellipse at 14% 18%,rgba(165,130,220,.22),transparent 30%), radial-gradient(ellipse at 84% 62%,rgba(108,91,179,.22),transparent 34%), linear-gradient(145deg,#27204d 0%,#171536 58%,#090f27 100%)",
  deepsea: "repeating-linear-gradient(165deg,rgba(135,191,224,.055) 0 1px,transparent 1px 18px), radial-gradient(ellipse at 80% 12%,rgba(91,168,202,.24),transparent 32%), radial-gradient(ellipse at 10% 76%,rgba(55,112,157,.2),transparent 35%), linear-gradient(155deg,#0a2038 0%,#0b1831 54%,#071222 100%)",
  dusk: "repeating-linear-gradient(90deg,rgba(210,183,146,.05) 0 1px,transparent 1px 34px), radial-gradient(ellipse at 78% 8%,rgba(190,145,194,.22),transparent 31%), radial-gradient(ellipse at 10% 70%,rgba(129,96,160,.18),transparent 34%), linear-gradient(150deg,#342541 0%,#211934 55%,#0b1028 100%)",
};

type HomeCopy = { eyebrow:string; headlineTop:string; headlineAccent:string; description:string; section:string; begin:string; activity:string; recent:string; activityEmpty:string; community:string; fromCommunity:string; question:string; questionDesc:string; footer:string; footerNote:string };
const homeCopy: Partial<Record<LocaleCode,HomeCopy>> = {
 id:{eyebrow:"RUANG TANYA JAWAB TERBUKA",headlineTop:"Duduk dulu.",headlineAccent:"Ceritakan apa yang kamu cari.",description:"Neftis adalah ruang tanya jawab dengan AI dan teman-teman yang mau ikut mikir.",section:"RUANG BERSAMA",begin:"Mulai jelajahi",activity:"AKTIVITASMU",recent:"Aktivitas terbaru",activityEmpty:"Aktivitasmu akan muncul di sini saat kamu menjelajahi Neftis.",community:"JEJAK KOMUNITAS",fromCommunity:"Dari komunitas",question:"Alat kecil apa yang paling menghemat waktumu?",questionDesc:"Bagikan utilitas sederhana yang membuat pekerjaan sehari-hari lebih mudah.",footer:"© NEFTIS / RUANG DIGITAL",footerNote:"TERBUKA UNTUK SEMUA · DIBUAT UNTUK DIJELAJAHI"},
 en:{eyebrow:"AN OPEN DIGITAL SPACE",headlineTop:"Make room for",headlineAccent:"what comes next.",description:"A shared place to discover useful tools, think with AI, exchange ideas, and learn something new.",section:"THE COMMONS",begin:"A place to begin",activity:"YOUR ACTIVITY",recent:"Recent activity",activityEmpty:"Your activity will appear here as you explore Neftis.",community:"COMMUNITY SIGNAL",fromCommunity:"From the community",question:"What small tool saves you the most time?",questionDesc:"Share the little utilities that make everyday work easier.",footer:"© NEFTIS / DIGITAL COMMONS",footerNote:"OPEN BY DESIGN · MADE TO EXPLORE"},
 zh:{eyebrow:"开放的数字空间",headlineTop:"为下一步",headlineAccent:"留出空间。",description:"在这里发现实用工具、借助 AI 思考、交流想法，并学习新知识。",section:"共享空间",begin:"从这里开始",activity:"你的动态",recent:"最近动态",activityEmpty:"探索 Neftis 时，你的动态会显示在这里。",community:"社区动态",fromCommunity:"来自社区",question:"哪款小工具最能帮你节省时间？",questionDesc:"分享让日常工作更轻松的小工具。",footer:"© NEFTIS / 数字共享空间",footerNote:"开放共享 · 探索更多"},
 ja:{eyebrow:"ひらかれたデジタル空間",headlineTop:"次の可能性に",headlineAccent:"余白をつくろう。",description:"便利なツールを見つけ、AIと考え、アイデアを交換し、新しいことを学べる共有スペース。",section:"共有スペース",begin:"ここから始める",activity:"あなたのアクティビティ",recent:"最近のアクティビティ",activityEmpty:"Neftisを探索すると、ここに履歴が表示されます。",community:"コミュニティ",fromCommunity:"コミュニティから",question:"一番時間を節約してくれる小さなツールは？",questionDesc:"日々の作業を楽にする便利なツールを共有しましょう。",footer:"© NEFTIS / デジタルコモンズ",footerNote:"誰にでも開かれた場所 · 探索しよう"},
 ko:{eyebrow:"열린 디지털 공간",headlineTop:"다음 가능성을 위한",headlineAccent:"여백을 만드세요.",description:"유용한 도구를 발견하고 AI와 함께 생각하며 아이디어를 나누고 새로운 것을 배우는 공간입니다.",section:"공유 공간",begin:"여기서 시작하기",activity:"내 활동",recent:"최근 활동",activityEmpty:"Neftis를 둘러보면 활동이 여기에 표시됩니다.",community:"커뮤니티 소식",fromCommunity:"커뮤니티에서",question:"시간을 가장 많이 아껴주는 작은 도구는 무엇인가요?",questionDesc:"일상을 더 편하게 만드는 유용한 도구를 공유해 보세요.",footer:"© NEFTIS / 디지털 커먼즈",footerNote:"모두에게 열린 공간 · 자유롭게 탐색"},
 es:{eyebrow:"UN ESPACIO DIGITAL ABIERTO",headlineTop:"Haz espacio para",headlineAccent:"lo que viene.",description:"Un lugar compartido para descubrir herramientas útiles, pensar con IA, intercambiar ideas y aprender.",section:"ESPACIO COMÚN",begin:"Un lugar para empezar",activity:"TU ACTIVIDAD",recent:"Actividad reciente",activityEmpty:"Tu actividad aparecerá aquí mientras exploras Neftis.",community:"SEÑAL DE LA COMUNIDAD",fromCommunity:"De la comunidad",question:"¿Qué pequeña herramienta te ahorra más tiempo?",questionDesc:"Comparte utilidades que facilitan el trabajo diario.",footer:"© NEFTIS / ESPACIO DIGITAL",footerNote:"ABIERTO PARA TODOS · HECHO PARA EXPLORAR"},
 pt:{eyebrow:"UM ESPAÇO DIGITAL ABERTO",headlineTop:"Abra espaço para",headlineAccent:"o que vem a seguir.",description:"Um lugar compartilhado para descobrir ferramentas úteis, pensar com IA, trocar ideias e aprender.",section:"ESPAÇO COMUM",begin:"Um lugar para começar",activity:"SUA ATIVIDADE",recent:"Atividade recente",activityEmpty:"Sua atividade aparecerá aqui enquanto você explora o Neftis.",community:"SINAL DA COMUNIDADE",fromCommunity:"Da comunidade",question:"Qual pequena ferramenta mais economiza seu tempo?",questionDesc:"Compartilhe utilitários que facilitam o trabalho diário.",footer:"© NEFTIS / ESPAÇO DIGITAL",footerNote:"ABERTO A TODOS · FEITO PARA EXPLORAR"},
 fr:{eyebrow:"UN ESPACE NUMÉRIQUE OUVERT",headlineTop:"Faites place à",headlineAccent:"la suite.",description:"Un espace partagé pour découvrir des outils utiles, réfléchir avec l’IA, échanger des idées et apprendre.",section:"ESPACE COMMUN",begin:"Un lieu pour commencer",activity:"VOTRE ACTIVITÉ",recent:"Activité récente",activityEmpty:"Votre activité apparaîtra ici à mesure que vous explorez Neftis.",community:"ÉCHO DE LA COMMUNAUTÉ",fromCommunity:"De la communauté",question:"Quel petit outil vous fait gagner le plus de temps ?",questionDesc:"Partagez les utilitaires qui simplifient le quotidien.",footer:"© NEFTIS / ESPACE NUMÉRIQUE",footerNote:"OUVERT À TOUS · FAIT POUR EXPLORER"},
 de:{eyebrow:"EIN OFFENER DIGITALER RAUM",headlineTop:"Schaffe Raum für",headlineAccent:"das, was kommt.",description:"Ein gemeinsamer Ort, um nützliche Tools zu entdecken, mit KI zu denken, Ideen auszutauschen und Neues zu lernen.",section:"GEMEINSCHAFT",begin:"Hier beginnt es",activity:"DEINE AKTIVITÄTEN",recent:"Letzte Aktivitäten",activityEmpty:"Deine Aktivitäten erscheinen hier, wenn du Neftis erkundest.",community:"STIMME DER COMMUNITY",fromCommunity:"Aus der Community",question:"Welches kleine Tool spart dir am meisten Zeit?",questionDesc:"Teile kleine Helfer, die den Alltag leichter machen.",footer:"© NEFTIS / DIGITALER GEMEINSCHAFTSRAUM",footerNote:"OFFEN FÜR ALLE · ZUM ENTDECKEN"},
 hi:{eyebrow:"एक खुली डिजिटल जगह",headlineTop:"आने वाले कल के लिए",headlineAccent:"जगह बनाएं।",description:"उपयोगी टूल खोजें, AI के साथ सोचें, विचार साझा करें और कुछ नया सीखें।",section:"साझा स्थान",begin:"यहाँ से शुरू करें",activity:"आपकी गतिविधि",recent:"हाल की गतिविधि",activityEmpty:"Neftis एक्सप्लोर करने पर आपकी गतिविधि यहाँ दिखेगी।",community:"समुदाय की झलक",fromCommunity:"समुदाय से",question:"कौन-सा छोटा टूल आपका सबसे अधिक समय बचाता है?",questionDesc:"रोज़मर्रा के काम आसान बनाने वाले टूल साझा करें।",footer:"© NEFTIS / डिजिटल कॉमन्स",footerNote:"सबके लिए खुला · खोजने के लिए बना"},
 ru:{eyebrow:"ОТКРЫТОЕ ЦИФРОВОЕ ПРОСТРАНСТВО",headlineTop:"Освободите место",headlineAccent:"для нового.",description:"Общее пространство для полезных инструментов, идей, общения с ИИ и новых знаний.",section:"ОБЩЕЕ ПРОСТРАНСТВО",begin:"Начать отсюда",activity:"ВАША АКТИВНОСТЬ",recent:"Недавняя активность",activityEmpty:"Здесь появится ваша активность по мере знакомства с Neftis.",community:"СИГНАЛ СООБЩЕСТВА",fromCommunity:"От сообщества",question:"Какой небольшой инструмент экономит вам больше всего времени?",questionDesc:"Делитесь утилитами, которые упрощают повседневные задачи.",footer:"© NEFTIS / ЦИФРОВОЕ ПРОСТРАНСТВО",footerNote:"ОТКРЫТО ДЛЯ ВСЕХ · СОЗДАНО ДЛЯ ИССЛЕДОВАНИЯ"},
 tr:{eyebrow:"AÇIK BİR DİJİTAL ALAN",headlineTop:"Yeniliklere",headlineAccent:"yer açın.",description:"Yararlı araçları keşfetmek, yapay zekâyla düşünmek, fikir alışverişi yapmak ve öğrenmek için ortak bir alan.",section:"ORTAK ALAN",begin:"Buradan başlayın",activity:"ETKİNLİĞİNİZ",recent:"Son etkinlikler",activityEmpty:"Neftis'i keşfettikçe etkinliğiniz burada görünecek.",community:"TOPLULUKTAN",fromCommunity:"Topluluktan",question:"En çok zaman kazandıran küçük aracınız hangisi?",questionDesc:"Günlük işleri kolaylaştıran araçları paylaşın.",footer:"© NEFTIS / DİJİTAL ALAN",footerNote:"HERKESE AÇIK · KEŞFETMEK İÇİN TASARLANDI"},
 th:{eyebrow:"พื้นที่ดิจิทัลแบบเปิด",headlineTop:"เปิดพื้นที่ให้กับ",headlineAccent:"สิ่งใหม่ที่กำลังมา",description:"พื้นที่ส่วนกลางสำหรับค้นหาเครื่องมือที่มีประโยชน์ คิดร่วมกับ AI แลกเปลี่ยนไอเดีย และเรียนรู้สิ่งใหม่",section:"พื้นที่ส่วนกลาง",begin:"เริ่มต้นที่นี่",activity:"กิจกรรมของคุณ",recent:"กิจกรรมล่าสุด",activityEmpty:"กิจกรรมของคุณจะแสดงที่นี่เมื่อคุณสำรวจ Neftis",community:"เสียงจากชุมชน",fromCommunity:"จากชุมชน",question:"เครื่องมือเล็ก ๆ อะไรช่วยประหยัดเวลาของคุณได้มากที่สุด?",questionDesc:"แบ่งปันเครื่องมือที่ช่วยให้งานประจำวันง่ายขึ้น",footer:"© NEFTIS / พื้นที่ดิจิทัล",footerNote:"เปิดสำหรับทุกคน · สร้างเพื่อการค้นพบ"},
 vi:{eyebrow:"KHÔNG GIAN SỐ MỞ",headlineTop:"Dành chỗ cho",headlineAccent:"những điều sắp tới.",description:"Không gian chung để khám phá công cụ hữu ích, tư duy cùng AI, trao đổi ý tưởng và học điều mới.",section:"KHÔNG GIAN CHUNG",begin:"Bắt đầu từ đây",activity:"HOẠT ĐỘNG CỦA BẠN",recent:"Hoạt động gần đây",activityEmpty:"Hoạt động sẽ xuất hiện tại đây khi bạn khám phá Neftis.",community:"TÍN HIỆU CỘNG ĐỒNG",fromCommunity:"Từ cộng đồng",question:"Công cụ nhỏ nào giúp bạn tiết kiệm thời gian nhất?",questionDesc:"Chia sẻ tiện ích giúp công việc hằng ngày dễ dàng hơn.",footer:"© NEFTIS / KHÔNG GIAN SỐ",footerNote:"MỞ CHO MỌI NGƯỜI · ĐƯỢC TẠO ĐỂ KHÁM PHÁ"}

};

const routeByPage: Record<PageKey, string> = {
  home: "/", ai: "/ai", tools: "/tools", community: "/community",
  learn: "/learn", games: "/games", achievements: "/achievements", services: "/services",
};
const pageByRoute: Record<string, PageKey> = Object.fromEntries(
  Object.entries(routeByPage).map(([page, route]) => [route, page as PageKey]),
) as Record<string, PageKey>;


function NeftisIcon({name}:{name:PageKey}) {
 const paths:Record<PageKey,React.ReactNode>={
  home:<><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></>,
  ai:<><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"/><circle cx="12" cy="12" r="3"/></>,
  tools:<><path d="m14 7 3-3 4 4-3 3M13 8 5 16a2.8 2.8 0 1 0 4 4l8-8"/><path d="m5 5 4 4"/></>,
  community:<><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1"/></>,
  learn:<><path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v17H5.5A2.5 2.5 0 0 0 3 22z"/><path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H12v17h6.5A2.5 2.5 0 0 1 21 22z"/></>,
  games:<><path d="M6 8h12a4 4 0 0 1 3.8 5l-1.2 4a2 2 0 0 1-3.2 1l-2.4-2H9l-2.4 2a2 2 0 0 1-3.2-1l-1.2-4A4 4 0 0 1 6 8z"/><path d="M7 11v4M5 13h4M16 12h.01M18 14h.01"/></>,
  achievements:<><path d="m12 3 2.5 5.2 5.7.8-4.1 4 .9 5.7-5-2.7-5 2.7.9-5.7-4.1-4 5.7-.8z"/></>,
  services:<><path d="M7 17 17 7M8 7h9v9"/></>
 };
 return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function NeftisShell() {
  const pathname = usePathname();
  const router = useRouter();
  const [sessionUser, setSessionUser] = useState<{ name?: string | null; email?: string | null } | null>(null);
  useEffect(() => {
    let active = true;
    authClient.getSession().then(({ data }) => {
      if (active) setSessionUser(data?.user ?? null);
    }).catch(() => {
      if (active) setSessionUser(null);
    });
    return () => { active = false; };
  }, [pathname]);
  const page = pageByRoute[pathname] ?? "home";
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState("midnight");
  const [customAccent, setCustomAccent] = useState("#a9bcff");
  const [customBackground, setCustomBackground] = useState("");
  const [customPanel, setCustomPanel] = useState("");
  const [customText, setCustomText] = useState("");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [colorTarget, setColorTarget] = useState<"accent" | "background" | "panel" | "text" | null>(null);
  const [draftColor, setDraftColor] = useState("#a9bcff");
  const [language, setLanguage] = useState<LocaleCode>("id");
  const t = translations[language];
  const copy = homeCopy[language] ?? homeCopy.en!;
  const colorPalette = ["#a9bcff", "#c4d0ff", "#c1a9ed", "#8fb8d8", "#d2a9c5", "#0b1028", "#18234b", "#eef1ff"];
  const colorLabels = { accent: "Accent", background: "Background", panel: "Panel", text: "Text" } as const;
  const colorValues = { accent: customAccent, background: customBackground || (themes.find(([id]) => id === theme)?.[2] ?? "#0b1028"), panel: customPanel || "#151d3d", text: customText || "#eef1ff" };
  useEffect(() => {
    try {
      const savedLanguage = localStorage.getItem("neftis-language-v5") as LocaleCode | null;
      const savedTheme = localStorage.getItem("neftis-theme-v5");
      const savedAccent = localStorage.getItem("neftis-custom-accent-v5");
      const savedBackground = localStorage.getItem("neftis-custom-background-v5");
      const savedPanel = localStorage.getItem("neftis-custom-panel-v5");
      const savedText = localStorage.getItem("neftis-custom-text-v5");
      if (savedLanguage && savedLanguage in translations) setLanguage(savedLanguage);
      if (savedTheme && themes.some(([id]) => id === savedTheme)) setTheme(savedTheme);
      if (savedAccent && /^#[0-9a-f]{6}$/i.test(savedAccent)) setCustomAccent(savedAccent);
      if (savedBackground && /^#[0-9a-f]{6}$/i.test(savedBackground)) setCustomBackground(savedBackground);
      if (savedPanel && /^#[0-9a-f]{6}$/i.test(savedPanel)) setCustomPanel(savedPanel);
      if (savedText && /^#[0-9a-f]{6}$/i.test(savedText)) setCustomText(savedText);
    } catch (error) {
      console.warn("Neftis preferences could not be restored.", error);
    }
  }, []);
  useEffect(() => {
    const selected = themes.find(([id]) => id === theme) ?? themes[0];
    const root = document.documentElement;
    const background = customBackground || selected[2];
    const hex = background.replace("#", "");
    const brightness = hex.length === 6 ? (parseInt(hex.slice(0,2),16)*299 + parseInt(hex.slice(2,4),16)*587 + parseInt(hex.slice(4,6),16)*114)/1000 : 24;
    const isLight = brightness > 155;
    const panel = customPanel || `color-mix(in srgb, ${background} 88%, #fff)`;
    const textColor = customText || (isLight ? "#20252d" : "#f0f0ec");
    const mutedColor = isLight ? "#626873" : "#aab8d7";
    const lineColor = `color-mix(in srgb, ${isLight ? "#20252d" : "#dce6ff"} 19%, ${background})`;
    const accentHex = customAccent.replace("#", "");
    const accentBrightness = (parseInt(accentHex.slice(0,2),16)*299 + parseInt(accentHex.slice(2,4),16)*587 + parseInt(accentHex.slice(4,6),16)*114)/1000;
    root.style.setProperty("--bg", background);
    root.style.setProperty("--surface", panel);
    root.style.setProperty("--surface-2", `color-mix(in srgb, ${panel} 84%, ${isLight ? "#000" : "#fff"})`);
    root.style.setProperty("--line", lineColor);
    root.style.setProperty("--text", textColor);
    root.style.setProperty("--muted", mutedColor);
    root.style.setProperty("--dim", isLight ? "#8a8e95" : "#8796b7");
    root.style.setProperty("--accent", customAccent);
    root.style.setProperty("--nf-bg", background);
    root.style.setProperty("--nf-surface", panel);
    root.style.setProperty("--nf-surface-2", `color-mix(in srgb, ${panel} 84%, ${isLight ? "#000" : "#fff"})`);
    root.style.setProperty("--nf-text", textColor);
    root.style.setProperty("--nf-muted", mutedColor);
    root.style.setProperty("--nf-line", lineColor);
    root.style.setProperty("--nf-line-strong", `color-mix(in srgb, ${isLight ? "#20252d" : "#dce6ff"} 34%, ${background})`);
    root.style.setProperty("--nf-accent", customAccent);
    root.style.setProperty("--nf-wallpaper", wallpaperScenes[theme] ?? wallpaperScenes.midnight);
    root.style.setProperty("--accent-ink", accentBrightness > 155 ? "#171a10" : "#ffffff");
    root.style.setProperty("--shadow", isLight ? "0 18px 50px #25301a18" : "0 18px 50px #0005");
    root.dataset.theme = theme;
    root.dataset.scheme = isLight ? "light" : "dark";
    root.lang = language;
    root.dir = "ltr";
    root.style.colorScheme = isLight ? "light" : "dark";
    try {
      localStorage.setItem("neftis-theme-v5", theme);
      localStorage.setItem("neftis-custom-accent-v5", customAccent);
      localStorage.setItem("neftis-language-v5", language);
      localStorage.setItem("neftis-custom-background-v5", customBackground);
      localStorage.setItem("neftis-custom-panel-v5", customPanel);
      localStorage.setItem("neftis-custom-text-v5", customText);
    } catch (error) {
      console.warn("Neftis preferences could not be saved.", error);
    }
  }, [theme, customAccent, customBackground, customPanel, customText, language]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    function handleGlobalKeydown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        setLanguageOpen(false);
        setThemeOpen(false);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setLanguageOpen(false);
        setThemeOpen(false);
        setColorTarget(null);
        setMenuOpen(false);
      }
    }
    window.addEventListener("keydown", handleGlobalKeydown);
    return () => window.removeEventListener("keydown", handleGlobalKeydown);
  }, []);

  const [toast, setToast] = useState("");
  const localizedTitles: Record<PageKey,string> = {home:t.overview,ai:t.ai,tools:t.tools,community:t.community,learn:t.learn,games:t.games,achievements:t.achievements,services:t.services};

  const searchable = useMemo(() => [...navPrimary, ...navPersonal].map((item) => ({
    ...item,
    label: localizedTitles[item.id],
  })).filter((item) => item.label.toLowerCase().includes(query.toLowerCase())), [query, language]);

  function openColorEditor(target: "accent" | "background" | "panel" | "text") {
    setColorTarget(target);
    setDraftColor(colorValues[target]);
  }
  function applyCustomColor() {
    if (!/^#[0-9a-f]{6}$/i.test(draftColor)) return;
    if (colorTarget === "accent") setCustomAccent(draftColor);
    if (colorTarget === "background") setCustomBackground(draftColor);
    if (colorTarget === "panel") setCustomPanel(draftColor);
    if (colorTarget === "text") setCustomText(draftColor);
    setColorTarget(null);
  }
  function navigate(next: PageKey) {
    setMenuOpen(false);
    setSearchOpen(false);
    if (routeByPage[next] !== pathname) router.push(routeByPage[next]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function notify(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(""), 2200);
  }
  return (
    <div className="app-shell" lang={language} dir="ltr" data-page={page}>
      <aside id="neftis-sidebar" className={`sidebar ${menuOpen ? "open" : ""}`}>
        <a className="brand" href="#home" onClick={(e) => { e.preventDefault(); navigate("home"); }} aria-label="Neftis home">
          <span className="brand-mark"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 31V9l22 22V9" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="31" cy="9" r="3" fill="var(--accent)"/></svg></span>
          <span className="brand-name">neftis<span>.</span><small>DIGITAL COMMONS</small></span>
        </a>
        <div className="workspace-label">{t.workspace} <span>PUBLIC</span></div>
        <nav className="primary-nav" aria-label="Main navigation">
          {navPrimary.map((item) => <button key={item.id} className={`nav-link ${page === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}>
            <span className="nav-icon"><NeftisIcon name={item.id} /></span><span>{(item.id === "home" ? t.overview : item.id === "ai" ? t.ai : item.id === "tools" ? t.tools : item.id === "community" ? t.community : item.id === "learn" ? t.learn : item.id === "games" ? t.games : item.id === "achievements" ? t.achievements : t.services)}</span>{item.isNew && <b className="nav-new">NEW</b>}
          </button>)}
        </nav>
        <div className="sidebar-divider" />
        <div className="workspace-label">{t.yourSpace}</div>
        <nav className="primary-nav" aria-label="Personal navigation">
          {navPersonal.map((item) => <button key={item.id} className={`nav-link ${page === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}><span className="nav-icon"><NeftisIcon name={item.id} /></span><span>{item.id === "achievements" ? t.achievements : t.services}</span></button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="status-card"><span className="status-dot" /><div><strong>Terbuka untuk semua</strong><small>Ruang bersama</small></div></div>
          <button className="profile-button" onClick={() => router.push(sessionUser ? "/dashboard" : "/login")}><span className="avatar">{sessionUser?.name?.slice(0, 1).toUpperCase() ?? "G"}</span><span><strong>{sessionUser?.name ?? "Pengunjung"}</strong><small>{sessionUser?.email ?? "Belum masuk"}</small></span><span className="more">↗</span></button>
        </div>
      </aside>

      {menuOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <a className="global-brand" href="/" onClick={(e) => { e.preventDefault(); navigate("home"); }} aria-label="Neftis home">
            <span className="global-brand-mark"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 31V9l22 22V9" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"/><circle cx="31" cy="9" r="3" fill="var(--accent)"/></svg></span>
            <span>neftis<span>.</span><small>COMMONS / 001</small></span>
          </a>
          <nav className="global-nav" aria-label="Main navigation">
            {navPrimary.map((item) => <button key={item.id} className={page === item.id ? "global-nav-link active" : "global-nav-link"} onClick={() => navigate(item.id)} aria-current={page === item.id ? "page" : undefined}>
              <span>{item.label === "Overview" ? "01" : item.id === "ai" ? "02" : item.id === "tools" ? "03" : item.id === "community" ? "04" : item.id === "learn" ? "05" : "06"}</span>{localizedTitles[item.id]}
            </button>)}
          </nav>
          <div className="topbar-actions">
            <button className="search-trigger" onClick={() => setSearchOpen(true)} aria-haspopup="dialog" aria-label={t.search}><span>⌕</span><span>{t.search}</span><kbd>⌘ K</kbd></button>
            <div className="preference-wrap">
              <button className="icon-button preference-trigger language-trigger" onClick={() => {setLanguageOpen(!languageOpen);setThemeOpen(false);}} aria-expanded={languageOpen} aria-label="Choose language"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg><span>{language.toUpperCase()}</span><span className="preference-chevron">⌄</span></button>
              {languageOpen && <div className="preference-menu language-menu" role="listbox" aria-label="Languages">{languages.map((item) => <button key={item.code} role="option" aria-selected={language === item.code} className={language === item.code ? "selected" : ""} onClick={() => {setLanguage(item.code);setLanguageOpen(false);}}><span>{item.native}</span><small>{item.name}</small></button>)}</div>}
            </div>
            <div className="preference-wrap">
              <button className="icon-button preference-trigger" onClick={() => {setThemeOpen(!themeOpen);setLanguageOpen(false);}} aria-expanded={themeOpen} aria-label="Choose theme">◐⌄</button>
              {themeOpen && <div className="preference-menu theme-menu" aria-label="Themes">
                <div className="preference-menu-head"><div><span className="section-kicker">SUASANA NEFTIS</span><strong>Wallpaper & tema</strong></div><button className="menu-close" onClick={() => setThemeOpen(false)} aria-label="Close themes">×</button></div>
                <div className="theme-options">{themes.map(([id,name,bg,accent]) => <button key={id} className={theme === id ? "selected theme-choice" : "theme-choice"} onClick={() => {setTheme(id);setCustomAccent(accent);setCustomBackground("");setCustomPanel("");setCustomText("");}} title={name} aria-label={`${name} theme`} aria-pressed={theme === id}><span className="theme-swatch" style={{background:`linear-gradient(135deg, ${bg} 0 52%, ${accent} 52% 100%)`,borderColor:accent}}>{theme === id && <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}</span><span>{name}</span></button>)}</div>
                <div className="customizer-head"><span>Atur warna sendiri</span><small>PERSONAL</small></div>
                <div className="custom-colors">{(["accent","background","panel","text"] as const).map((target) => <button key={target} className="color-setting" onClick={() => openColorEditor(target)}><span>{colorLabels[target]}</span><i style={{background:colorValues[target]}}/><code>{colorValues[target].toUpperCase()}</code></button>)}</div>
                {colorTarget && <div className="color-editor"><div className="color-editor-head"><strong>{colorLabels[colorTarget]} color</strong><button className="menu-close" onClick={() => setColorTarget(null)} aria-label="Close color editor">×</button></div><div className="color-swatches">{colorPalette.map((color) => <button key={color} aria-label={color} title={color} className={draftColor.toLowerCase() === color ? "active" : ""} style={{background:color}} onClick={() => setDraftColor(color)} />)}</div><label className="hex-field"><span>HEX</span><input value={draftColor} maxLength={7} spellCheck={false} onChange={(e) => setDraftColor(e.target.value)} aria-label="Hex color value"/><span className="hex-preview" style={{background:/^#[0-9a-f]{6}$/i.test(draftColor) ? draftColor : "transparent"}} /></label><div className="color-editor-actions"><button onClick={() => setColorTarget(null)}>Cancel</button><button className="apply-color" disabled={!/^#[0-9a-f]{6}$/i.test(draftColor)} onClick={applyCustomColor}>Apply color</button></div></div>}
                <button className="reset-preferences" onClick={() => {setTheme("midnight");setCustomAccent("#a9bcff");setCustomBackground("");setCustomPanel("");setCustomText("");setLanguage("id");setColorTarget(null);}}>Reset preferences</button>
              </div>}
            </div>
            <button className="sign-in-button" onClick={() => router.push(sessionUser ? "/dashboard" : "/login")}>{sessionUser ? "Dashboard" : t.signIn}</button>
          </div>
        </header>

        <div className="content-wrap">
          {page === "home" && <>
            <section className="page-view active">
              <div className="atlas-stage">
                <div className="atlas-meta"><span>NEFTIS / DIGITAL COMMONS</span><span>FIELD EDITION — 001</span></div>
                <motion.section className="atlas-hero" initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
                  <div className="atlas-copy">
                    <div className="atlas-overline"><span className="atlas-overline-mark">N°</span><span>{copy.eyebrow}</span><i /></div>
                    <h1><span>{copy.headlineTop}</span><em>{copy.headlineAccent}</em></h1>
                    <p className="atlas-description">{copy.description}</p>
                    <div className="atlas-actions">
                      <button className="atlas-primary" onClick={() => navigate("ai")}>{t.openAI}<span>↗</span></button>
                      <button className="atlas-secondary" onClick={() => navigate("tools")}>{t.explore}<span>→</span></button>
                    </div>
                    <div className="atlas-footnote"><span>01—08</span><i /> TEMPAT UNTUK BERTANYA DAN BERBAGI</div>
                  </div>
                  <div className="atlas-visual moonlit-visual" aria-label="Ilustrasi taman malam dan percakapan Neftis">
                    <div className="atlas-visual-caption"><span>FIG. 01</span><span>MALAM DI NEFTIS</span></div>
                    <svg className="atlas-map moonlit-scene" viewBox="0 0 680 700" role="img" aria-label="Pemandangan malam dengan jendela, bulan, tanaman, dan serpihan kristal">
  <defs>
    <linearGradient id="night-sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#263b78"/><stop offset=".55" stopColor="#172a5a"/><stop offset="1" stopColor="#0b1537"/></linearGradient>
    <linearGradient id="window-glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9eb8f0" stopOpacity=".34"/><stop offset="1" stopColor="#7b9cdb" stopOpacity=".02"/></linearGradient>
    <linearGradient id="hair-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2f5ff"/><stop offset=".55" stopColor="#a9bee9"/><stop offset="1" stopColor="#627db8"/></linearGradient>
    <linearGradient id="crystal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f4f7ff"/><stop offset=".5" stopColor="#9bbaff"/><stop offset="1" stopColor="#5475c2"/></linearGradient>
    <filter id="moon-blur"><feGaussianBlur stdDeviation="20"/></filter>
  </defs>
  <rect width="680" height="700" fill="url(#night-sky)"/>
  <circle cx="505" cy="150" r="92" fill="#a8c2ff" opacity=".14" filter="url(#moon-blur)"/>
  <circle cx="505" cy="150" r="54" fill="#dbe6ff" opacity=".78"/>
  <circle cx="526" cy="132" r="53" fill="#283d78" opacity=".48"/>
  <path d="M0 0h132v700H0z" fill="#171c39" opacity=".9"/>
  <path d="M126 0v700M142 0v700" stroke="#9caedb" strokeOpacity=".23" strokeWidth="3"/>
  <rect x="146" y="22" width="500" height="590" rx="5" fill="url(#window-glow)" stroke="#9fb4e4" strokeOpacity=".5" strokeWidth="5"/>
  <path d="M395 22v590M146 310h500" stroke="#9fb4e4" strokeOpacity=".35" strokeWidth="4"/>
  <path d="M0 612h680v88H0z" fill="#111832"/>
  <path d="M0 620h680" stroke="#a6b8e7" strokeOpacity=".42" strokeWidth="3"/>
  <g fill="#c6d5fa" opacity=".86">
    <path d="M642 0c-50 35-62 72-52 114 26-13 50-44 52-114ZM596 22c-44 7-74 35-82 78 35-2 67-30 82-78ZM664 95c-48-4-78 18-92 57 36 8 74-16 92-57ZM553 0c-27 35-28 65-10 91 22-16 31-50 10-91Z"/>
    <path d="M650 170c-47-10-78 7-99 45 39 14 79-2 99-45ZM590 145c-42 4-67 29-71 68 37-4 66-29 71-68Z"/>
  </g>
  <g fill="none" stroke="#e0e9ff" strokeOpacity=".55" strokeWidth="2">
    <path d="M650 0c-20 67-45 107-90 152M596 22c-8 41-18 75-36 103M664 95c-39 17-66 39-91 75"/>
  </g>
  <g fill="url(#crystal)" stroke="#e8efff" strokeOpacity=".7" strokeWidth="2">
    <path d="m208 130 14-39 17 37-15 31z"/><path d="m558 320 13-34 17 36-17 26z"/>
    <path d="m86 360 11-29 17 28-13 25z"/><path d="m430 70 10-26 13 25-12 22z"/>
  </g>
  <g fill="#dce6ff" opacity=".7"><circle cx="300" cy="112" r="2"/><circle cx="370" cy="225" r="2"/><circle cx="478" cy="260" r="1.8"/><circle cx="250" cy="400" r="2"/><circle cx="610" cy="430" r="1.5"/><circle cx="330" cy="520" r="1.5"/></g>
  <ellipse cx="360" cy="620" rx="126" ry="20" fill="#060d25" opacity=".65"/>
  <path d="M312 606c-7-52 2-101 27-129 17-20 47-29 69-12 24 18 32 65 26 141z" fill="#121b3e"/>
  <path d="M328 481c-25-52-13-118 27-143 36-23 77-3 83 36 6 42-19 79-47 105-23 20-44 23-63 2z" fill="url(#hair-silver)"/>
  <path d="M355 361c-44-22-69 4-80 43-11 40-6 76-35 111 41-10 64-37 82-67 19-31 43-45 33-87z" fill="#829bd0"/>
  <path d="M393 347c37 14 52 45 43 87-7 31-26 54-44 69 47-9 78-54 72-102-5-40-32-67-71-54z" fill="#b8c9ee"/>
  <path d="M343 474c-35 19-48 65-42 132h128c-2-54-13-102-42-128-15-13-29-15-44-4z" fill="#dbe5fb"/>
  <path d="M345 490c-21 25-23 61-16 115M385 487c24 30 29 72 27 119" fill="none" stroke="#8da6d6" strokeWidth="3" opacity=".7"/>
  <path d="M290 606h148" stroke="#8d9fc9" strokeOpacity=".35" strokeWidth="4"/>
</svg>
                    <div className="atlas-coordinate atlas-coordinate-a">06°12′ S<br/>106°49′ E</div>
                    <div className="atlas-coordinate atlas-coordinate-b">THINK / MAKE / SHARE</div>
                    <div className="atlas-visual-index">N</div>
                    <div className="moonlit-scene-note"><span>NEFTIS / ARCHIVE 01</span><span>Di bawah cahaya bulan</span></div>
                  </div>
                </motion.section>
                <div className="atlas-bottomline"><span>01 <b>THINK</b></span><span>02 <b>MAKE</b></span><span>03 <b>TEMUKAN</b></span><span className="atlas-bottom-note">TEMPAT UNTUK MENEMUKAN IDE</span></div>
              </div>
              <div className="section-heading" data-reveal><div><span className="section-kicker">{copy.section}</span><h2>{copy.begin}</h2></div><span className="section-count">01 / 04</span></div>
              <div className="atlas-space-list" data-reveal>{spaces.map((space) => <button key={space.id} className={`atlas-space-row ${space.tone}`} onClick={() => navigate(space.id)}><span className="atlas-space-no">{space.no}</span><span className="atlas-space-symbol"><NeftisIcon name={space.id} /></span><span className="atlas-space-copy"><small>{space.tag}</small><strong>{space.title}</strong><em>{space.desc}</em></span><span className="atlas-space-arrow">↗</span></button>)}</div>
              <section className="home-principles" data-reveal>
                <div className="home-principles-heading"><span className="section-kicker">MULAI DARI HAL KECIL</span><h2>Jelajahi dulu.<br/><em>Temukan yang berguna.</em></h2><p>Neftis menghubungkan alat, pengetahuan, dan ruang berbagi dalam satu tempat yang bisa kamu jelajahi sesuai kebutuhan.</p></div>
                <div className="home-principles-grid">
                  <article><span>01 / PIKIR</span><div className="principle-symbol">✳</div><h3>Berpikir bersama AI</h3><p>Pilih layanan AI, lalu gunakan model yang paling sesuai dengan pekerjaanmu.</p></article>
                  <article><span>02 / BUAT</span><div className="principle-symbol">⌘</div><h3>Buat dengan alat</h3><p>Gunakan alat sederhana untuk merapikan pekerjaan dan mencoba ide.</p></article>
                  <article><span>03 / BERBAGI</span><div className="principle-symbol">◎</div><h3>Belajar bersama</h3><p>Catat hal yang kamu pelajari dan bagikan jika mungkin berguna bagi orang lain.</p></article>
                </div>
              </section>
              <div className="lower-grid" data-reveal>
                <section className="panel activity-panel"><div className="panel-heading"><div><span className="section-kicker">{copy.activity}</span><h3>{copy.recent}</h3></div><button className="text-link" onClick={() => navigate("achievements")}>Lihat semua ↗</button></div><div className="activity-list"><div className="empty-state"><span>◌</span><p>{copy.activityEmpty}</p></div></div></section>
                <section className="panel signal-panel"><div className="panel-heading"><div><span className="section-kicker">{copy.community}</span><h3>{copy.fromCommunity}</h3></div><button className="text-link" onClick={() => navigate("community")}>Kunjungi ↗</button></div><div className="signal-post"><span className="signal-tag">DISCUSSION / 001</span><h4>{copy.question}</h4><p>{copy.questionDesc}</p><div className="signal-foot"><span>PAPAN KOMUNITAS</span><span>↗</span></div></div></section>
              </div>
              <footer className="page-footer"><span>{copy.footer}</span><span>{copy.footerNote}</span></footer>
            </section>
          </>}

          {page === "ai" && <section className="page-view active ai-workspace">
            <div className="page-intro"><div><span className="section-kicker">01 / RUANG AI</span><h1>Neftis <em>AI</em></h1><p>Sambungkan model pilihanmu, lalu mulai bertanya.</p></div><div className="intro-side-label">PENGATURAN MODEL<br />RUANG PERCAKAPAN</div></div>
            <AIWorkspace />
          </section>}

                    {page === "tools" && <ToolsLibrary language={language} />}

          {page === "community" && <section className="page-view active community-space">
            <PageIntro number="03" title={<>Ruang <em>bersama</em></>} desc="Tempat bertukar pertanyaan, pengalaman, dan temuan bersama." side={<>PAPAN KOMUNITAS<br />TERBUKA UNTUK SEMUA</>} />
            <div className="community-desk">
              <main className="community-feed">
                <div className="community-feed-bar"><div><span className="section-kicker">PERCAKAPAN TERBUKA</span><h2>Ruang percakapan</h2></div><span className="community-count">BELUM ADA TOPIK</span></div>
                <div className="community-empty-state"><div className="community-empty-mark">◎</div><span className="section-kicker">MULAI DARI SATU PERTANYAAN</span><h3>Belum ada yang membuka percakapan.</h3><p>Punya sesuatu yang ingin ditanyakan atau dibagikan? Mulai dari sini.</p><a className="button button-primary" href="/login">Masuk <span>↗</span></a></div>
              </main>
              <aside className="community-sidebar">
                <section className="community-info-card"><span className="section-kicker">CATATAN RUANG</span><h3>Biar obrolan tetap nyaman.</h3><ul><li>Ceritakan konteks saat bertanya.</li><li>Tulis langkah yang berhasil kamu coba.</li><li>Hargai privasi dan karya orang lain.</li></ul></section>
                <section className="community-topic-card"><span className="section-kicker">TOPIK</span><div><b>AI & prompt</b><b>Web & code</b><b>Alat digital</b><b>Learning</b><b>Ide & proyek</b></div></section>
              </aside>
            </div>
          </section>}

          {page === "learn" && <section className="page-view active learning-space">
            <PageIntro number="04" title={<>Ruang <em>belajar</em></>} desc="Catatan dan panduan untuk memahami hal-hal yang sedang kamu pelajari." side={<>CATATAN<br />BACA / COBA</>} />
            <div className="learning-hero">
              <section className="learning-feature"><span className="section-kicker">PILIHAN MINGGU INI / 001</span><div className="learning-orbit" aria-hidden="true"><span>AI</span></div><div><span className="learning-level">MULAI DARI DASAR · 4 TOPIK</span><h2>Memahami AI, pelan-pelan.</h2><p>Kenali cara kerja model, susun prompt yang jelas, pahami batasan, dan evaluasi hasil dengan kritis.</p></div><span className="learning-feature-index">01</span></section>
              <aside className="learning-note"><span className="section-kicker">CARA BELAJAR</span><h3>Baca. Coba. Pahami.</h3><p>Materi singkat yang bisa langsung kamu coba.</p><div className="learning-note-rule"><span>READ</span><i/><span>TRY</span><i/><span>REFLECT</span></div></aside>
            </div>
            <div className="learning-library-head"><div><span className="section-kicker">DAFTAR CATATAN</span><h2>Pilih yang ingin dipelajari</h2></div><span>CATATAN NEFTIS</span></div>
            <div className="learning-path-list">
              <article><span className="learning-path-number">01</span><div><span className="section-kicker">DASAR AI</span><h3>Menulis prompt yang berguna</h3><p>Berikan konteks, tujuan, batasan, dan bentuk jawaban yang kamu butuhkan.</p></div><span className="learning-path-status">CATATAN</span></article>
              <article><span className="learning-path-number">02</span><div><span className="section-kicker">DASAR WEB</span><h3>Bagaimana website dimuat?</h3><p>Kenali browser, DNS, server, request, response, dan aset halaman.</p></div><span className="learning-path-status">CATATAN</span></article>
              <article><span className="learning-path-number">03</span><div><span className="section-kicker">ALUR KERJA DIGITAL</span><h3>Membangun alur kerja yang rapi</h3><p>Pilih alat berdasarkan kebutuhan dan kurangi langkah yang tidak perlu.</p></div><span className="learning-path-status">CATATAN</span></article>
            </div>
          </section>}

          {page === "games" && <section className="page-view active arcade-space">
            <PageIntro number="05" title={<>Ruang <em>main</em></>} desc="Permainan kecil untuk mengisi jeda." side={<>WAKTUNYA MAIN<br />SEBENTAR SAJA</>} />
            <div className="arcade-intro"><div><span className="section-kicker">PERMAINAN / 001</span><h2>Istirahat sebentar.<br/><em>Main satu ronde.</em></h2><p>Pilih permainan ringan untuk mengisi waktu luang.</p></div><div className="arcade-emblem" aria-hidden="true"><span>◇</span><i/><i/><i/></div></div>
            <div className="arcade-grid">
              <article className="arcade-card arcade-memory"><div className="arcade-card-art"><span>▦</span><i/><i/><i/><i/></div><div className="arcade-card-copy"><span>01 / MEMORY</span><h3>Memory Grid</h3><p>Latih ingatan visual lewat pola yang berubah.</p><small>SEGERA HADIR</small></div></article>
              <article className="arcade-card arcade-reaction"><div className="arcade-card-art"><span>◉</span><i/></div><div className="arcade-card-copy"><span>02 / REFLEX</span><h3>Reaction Test</h3><p>Ukur seberapa cepat kamu merespons sinyal.</p><small>SEGERA HADIR</small></div></article>
              <article className="arcade-card arcade-pattern"><div className="arcade-card-art"><span>⌁</span><i/><i/><i/></div><div className="arcade-card-copy"><span>03 / PATTERN</span><h3>Signal Sequence</h3><p>Ikuti urutan dan temukan pola berikutnya.</p><small>SEGERA HADIR</small></div></article>
            </div>
          </section>}

          {page === "achievements" && <section className="page-view active milestones-space">
            <PageIntro number="06" title={<>Jejak <em>perjalanan</em></>} desc="Pencapaian akan mencatat perjalanan saat aktivitas akun mulai terhubung." side={<>PERJALANAN AKUN<br />PENCAPAIAN</>} />
            <div className="milestone-hero"><div><span className="section-kicker">PERJALANANMU DI NEFTIS</span><h2>Setiap penemuan<br/>punya <em>jejak.</em></h2><p>Ruang ini akan mengumpulkan pencapaian dari aktivitas nyata—menjelajahi alat, mempelajari materi, dan berkontribusi pada komunitas.</p></div><div className="milestone-stamp"><span>✧</span><small>TERKUMPUL<br/>SEIRING WAKTU</small></div></div>
            <div className="milestone-collection">
              <article><span>01</span><div><b>Explorer</b><small>Jelajahi beberapa ruang Neftis.</small></div><i>BELUM TERBUKA</i></article>
              <article><span>02</span><div><b>Pemecah masalah</b><small>Gunakan alat untuk menyelesaikan tugas.</small></div><i>BELUM TERBUKA</i></article>
              <article><span>03</span><div><b>Pembelajar</b><small>Selesaikan catatan pembelajaran.</small></div><i>BELUM TERBUKA</i></article>
              <article><span>04</span><div><b>Suara komunitas</b><small>Bagikan pengetahuan kepada komunitas.</small></div><i>BELUM TERBUKA</i></article>
            </div>
          </section>}

          {page === "services" && <section className="page-view active services-space">
            <PageIntro number="07" title={<>Bantuan <em>digital</em></>} desc="Bantuan untuk website, alat digital, dan pekerjaan teknis." side={<>DAFTAR LAYANAN<br />NEFTIS</>} />
            <div className="services-lead"><span className="section-kicker">LAYANAN NEFTIS</span><h2>Ada yang ingin<br/><em>kamu buat?</em></h2><p>Lihat bantuan yang tersedia untuk proyekmu.</p></div>
            <div className="service-directory">
              <article><span className="service-index">01</span><div><span className="section-kicker">WEB / PRODUCT</span><h3>Website dan produk digital</h3><p>Website responsif, landing page, dashboard, dan prototipe produk digital.</p></div><span className="service-arrow">↗</span></article>
              <article><span className="service-index">02</span><div><span className="section-kicker">AUTOMATION</span><h3>Alat dan otomasi</h3><p>Utilitas khusus dan otomasi untuk mengurangi pekerjaan berulang.</p></div><span className="service-arrow">↗</span></article>
              <article><span className="service-index">03</span><div><span className="section-kicker">LEARNING</span><h3>Panduan teknis</h3><p>Panduan implementasi, dokumentasi, dan pendampingan teknis yang mudah diikuti.</p></div><span className="service-arrow">↗</span></article>
            </div>
          </section>}
        </div>
      </main>

            <NeftisMascot pose={mascotPoseByPage[page]} />
      <nav className="mobile-dock" aria-label="Main navigation">
        {navPrimary.map((item) => <button key={item.id} className={page === item.id ? "mobile-dock-link active" : "mobile-dock-link"} onClick={() => navigate(item.id)} aria-current={page === item.id ? "page" : undefined}>
          <span className="mobile-dock-icon"><NeftisIcon name={item.id} /></span><small>{localizedTitles[item.id]}</small>
        </button>)}
      </nav>
      {searchOpen && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSearchOpen(false); }}><section className="modal panel" role="dialog" aria-modal="true" aria-label="Search Neftis"><div className="modal-head"><span className="section-kicker">PENCARIAN NEFTIS</span><button className="icon-button" onClick={() => setSearchOpen(false)}>×</button></div><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari halaman atau topik..." aria-label="Search Neftis spaces" />{searchable.length ? searchable.map((item) => <button className="search-result" key={item.id} onClick={() => navigate(item.id)}>{item.label}<span>BUKA ↗</span></button>) : <p className="empty-state">Tidak ada halaman yang cocok.</p> }</section></div>}
      {toast && <div className="toast show" role="status">{toast}</div>}
    </div>
  );
}

function PageIntro({ number, title, desc, side }: { number: string; title: React.ReactNode; desc: string; side: React.ReactNode }) {
  return <div className="page-intro"><div><span className="section-kicker">{number} / NEFTIS SPACE</span><h1>{title}</h1><p>{desc}</p></div><div className="intro-side-label">{side}</div></div>;
}
