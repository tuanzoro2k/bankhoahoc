import { Phone, EnvelopeSimple, Globe, ChatCircleDots } from "@/components/ui/icon";

// TODO: thay bằng contact thật của user khi có
const HOTLINE = "0899 666 898";
const HOTLINE_TEL = "0899666898";
const EMAIL = "hello@bankhoahoc.vn";

export function UtilityBar() {
  return (
    <div className="hidden border-b border-zinc-800/40 bg-zinc-950 text-zinc-300 md:block">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-6 px-4 py-2 text-[12px] sm:px-6 lg:px-8">
        <div className="flex items-center gap-5">
          <a
            href={`tel:${HOTLINE_TEL}`}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-yellow-300"
          >
            <Phone size={12} weight="fill" className="text-yellow-400" />
            <span>
              Hotline:{" "}
              <span className="tabular font-medium text-white">{HOTLINE}</span>
            </span>
          </a>
          <a
            href={`mailto:${EMAIL}`}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-yellow-300"
          >
            <EnvelopeSimple size={12} className="text-yellow-400" />
            <span>{EMAIL}</span>
          </a>
        </div>
        <div className="flex items-center gap-5">
          <a
            href={`https://zalo.me/${HOTLINE_TEL}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-yellow-300"
          >
            <ChatCircleDots size={12} weight="fill" className="text-yellow-400" />
            <span>Chat Zalo</span>
          </a>
          <span className="text-zinc-700" aria-hidden>
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 text-zinc-400">
            <Globe size={12} />
            <span className="font-medium text-white">VN</span>
            <span className="text-zinc-600">·</span>
            <span>EN</span>
          </span>
        </div>
      </div>
    </div>
  );
}
