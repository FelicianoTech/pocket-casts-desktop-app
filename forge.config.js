module.exports = {
	packagerConfig: {},
	makers: [
		{
			name: '@electron-forge/maker-zip'
		},
		{
			name: '@electron-forge/maker-deb',
			config: {
				options: {
					productName: "Pocket Casts",
					genericName: "Podcast Player",
					maintainer: "Ricardo N Feliciano",
					homepage: "https://www.Feliciano.Tech",
					icon: "img/icon-x512.png",
					desktopTemplate: "forge.deb.desktop",
					categories: ["Audio", "AudioVideo"]
				}
			}
		},
		{
			name: '@electron-forge/maker-rpm',
			config: {
				options: {
					productName: "Pocket Casts",
					genericName: "Podcast Player",
					homepage: "https://www.Feliciano.Tech",
					icon: "img/icon-x512.png",
					desktopTemplate: "forge.rpm.desktop",
					categories: ["Audio", "AudioVideo"]
				}
			}
		}
	],
	publishers: [
		{
			name: '@electron-forge/publisher-github',
			config: {
				repository: {
					owner: 'FelicianoTech',
					name: 'pocket-casts-desktop-app'
				},
				generateReleaseNotes: true,
				prerelease: false,
				draft: false
			}
		}
	]
};
