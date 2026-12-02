import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "../../components/ui/AppSidebar";
import { createClient } from "@/lib/server";
import { redirect } from "next/navigation";
import Image from "next/image";


export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const supabase = await createClient();
    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if (error || !user) {
        redirect("/login");
    }

    return (
        <SidebarProvider>
        <AppSidebar />
        <main className="flex-1 min-w-0 bg-gray-50">
            <div className="flex justify-between">
                <SidebarTrigger className="ps-4 pt-4"/>

                <div className="flex items-center justify-between gap-3 pe-4 pt-4">
                  <Image
                    src="/img/tutwuri.png"
                    alt="Tut Wuri Handayani"
                    width={500}
                    height={500}
                    className="h-8 md:h-10 w-auto shrink-0 object-contain"
                  />
                  <Image
                    src="/img/unnes.png"
                    alt="Universitas Negeri Semarang"
                    width={1528}
                    height={2037}
                    className="h-8 md:h-10 w-auto shrink-0 object-contain"
                  />
                </div>
            </div>
            <div className="px-4 pt-4">
                {children}
            </div>
        </main>
        </SidebarProvider>
    )
}
