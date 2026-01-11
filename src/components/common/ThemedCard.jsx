import { useTheme } from '../../contexts/ThemeContext';

const ThemedCard = ({ children, className = '', style = {}, hover = true, ...props }) => {
  const { currentTheme } = useTheme();
  const colors = currentTheme?.colors || {};

  return (
    <div
      className={`rounded-xl p-5 shadow-md transition-all duration-300 ${hover ? 'hover:shadow-xl' : ''} ${className}`}
      style={{
        backgroundColor: colors.cardBg || 'var(--card-bg)',
        borderColor: colors.cardBorder || 'var(--card-border)',
        borderWidth: '1px',
        borderStyle: 'solid',
        color: colors.textPrimary || 'var(--text-primary)',
        ...style
      }}
      {...props}
    >
      {children}
    </div>
  );
};

export default ThemedCard;
