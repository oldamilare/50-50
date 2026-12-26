const COLORS = ['#6c63ff', '#0f9d76', '#d9480f', '#1c7ed6', '#c2255c', '#7a5c00', '#5f3dc4', '#0b7285', '#a61e4d', '#2b8a3e'];

const Avatar = ({ person, units = 1 }) => (
  <span className="avatar" style={{ backgroundColor: COLORS[person.color % COLORS.length] }} title={person.name}>
    {person.name.trim().slice(0, 2)}
    {units > 1 && <span className="avatar-units">{units}</span>}
  </span>
);

export default Avatar;
