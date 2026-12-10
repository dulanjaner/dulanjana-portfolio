
import {
    Award,
    Network,
    ShieldCheck,
    Cpu,
    Palette,
    Code,
    Database,
    Cloud,
} from "lucide-react";

const certificateIcons = {
    award: Award,
    network: Network,
    "shield-check": ShieldCheck,
    cpu: Cpu,
    palette: Palette,
    code: Code,
    database: Database,
    cloud: Cloud,
};

interface CertificateIconProps {
    name?: string | null;
    size?: number;
    className?: string;
}

export default function CertificateIcon({
    name,
    size = 20,
    className,
}: CertificateIconProps) {
    const Icon =
        certificateIcons[name as keyof typeof certificateIcons] ?? Award;

    return <Icon size={size} className={className} aria-hidden="true" />;
}
