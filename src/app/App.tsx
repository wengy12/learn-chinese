import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { AddWordPage } from "@/features/add-word/ui/AddWordPage";
import { AuthProvider } from "@/features/auth/ui/AuthProvider";
import { LoginPage } from "@/features/auth/ui/LoginPage";
import { RegisterPage } from "@/features/auth/ui/RegisterPage";
import { DeckDetailPage } from "@/features/folders/ui/DeckDetailPage";
import { FoldersHomePage } from "@/features/folders/ui/FoldersHomePage";
import { SimpleLearnPage } from "@/features/learn/ui/SimpleLearnPage";
import { TestSessionPage } from "@/features/test/ui/TestSessionPage";
import { seedDemoWordsIfDatabaseEmpty } from "@/entities/dictionary/seedDemo";
import { ThemeModeProvider } from "@/shared/theme/ThemeModeProvider";

export function App() {
  useEffect(() => {
    void seedDemoWordsIfDatabaseEmpty();
  }, []);

  return (
    <ThemeModeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<FoldersHomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/deck/:tag" element={<DeckDetailPage />} />
            <Route path="/learn/:tag" element={<SimpleLearnPage />} />
            <Route path="/test/:tag" element={<TestSessionPage />} />
            <Route path="/add" element={<AddWordPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeModeProvider>
  );
}
