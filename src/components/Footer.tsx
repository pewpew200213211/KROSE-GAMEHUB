import { Facebook, Instagram, Mail } from "lucide-react";

export default function Footer() {
    return (
        <footer className="w-full py-8 mt-20 border-t border-white/5 bg-[#0a0a0a]">
            <div className="max-w-7xl mx-auto px-8 flex flex-col md:flex-row justify-between items-center gap-6">

                {/* Copyright */}
                <p className="text-[10px] font-bold tracking-widest text-zinc-600 uppercase">
                    © 2026 KROSE GameHub. COPYRIGHT RESERVED.
                </p>

                {/* Socials */}
                <div className="flex items-center gap-6">
                    <a href="#" className="text-zinc-600 hover:text-white transition-colors">
                        <Instagram size={18} />
                    </a>
                    <a href="#" className="text-zinc-600 hover:text-white transition-colors">
                        <Facebook size={18} />
                    </a>
                    <a href="mailto:contact@krose.com" className="text-zinc-600 hover:text-white transition-colors">
                        <Mail size={18} />
                    </a>
                </div>
            </div>
        </footer>
    );
}
