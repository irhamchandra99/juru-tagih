import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Beranda() {
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1>Juru Tagih</h1>
          </CardTitle>
          <CardDescription>
            Membantu pemilik warung menagih kasbon.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary">Dalam pengembangan</Badge>
        </CardContent>
      </Card>
    </main>
  );
}
