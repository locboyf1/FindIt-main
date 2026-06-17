import { Colors } from "@/constants/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";
import { useColorScheme } from "react-native";

type ThemeType = 'light' | 'dark';

interface ThemeContextType {
    theme: ThemeType;
    colors: typeof Colors.light;
    isDarkMode: boolean;
    toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    // ThemeProvider cung cap mau sang/toi cho toan bo ung dung.
    const systemColorScheme = useColorScheme();
    const [theme, setTheme] = useState<ThemeType>('light');

    useEffect(() => {
        const loadTheme = async () => {
            // Uu tien theme user da chon, neu chua co thi lay theo he thong.
            const savedTheme = await AsyncStorage.getItem('user_theme');
            if (savedTheme === 'light' || savedTheme === 'dark') {
                setTheme(savedTheme);
            }
            else {
                setTheme(systemColorScheme === 'dark' ? 'dark' : 'light');
            }
        };
        loadTheme();
    }, [systemColorScheme]);

    const toggleTheme = async () => {
        // Doi theme va luu lai vao may.
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        await AsyncStorage.setItem('user_theme', newTheme);
    };
    const currentColors = theme === 'light' ? Colors.light : Colors.dark;

    return (
        <ThemeContext.Provider value={{
            theme,
            colors: currentColors as any,
            isDarkMode: theme === 'dark',
            toggleTheme
        }}>
            {children}
        </ThemeContext.Provider>
    );
}

export const useAppTheme = () => {
  // Hook dung trong cac man hinh de lay colors hien tai.
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme phải được đặt trong ThemeProvider');
  return context;
};
