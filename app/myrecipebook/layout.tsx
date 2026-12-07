import MyRecipeWorkspace from '../../components/MyRecipeWorkspace';
import './workspace.css';
export default function MyRecipeBookLayout({children}:{children:React.ReactNode}) {
 return <MyRecipeWorkspace>{children}</MyRecipeWorkspace>;
}
