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
					icon: {
						'16x16': "img/icons/16.png",
						'24x24': "img/icons/24.png",
						'32x32': "img/icons/32.png",
						'48x48': "img/icons/48.png",
						'64x64': "img/icons/64.png",
						'128x128': "img/icons/128.png",
						'256x256': "img/icons/256.png",
						'512x512': "img/icons/512.png"
					},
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
					icon: {
						'16x16': "img/icons/16.png",
						'24x24': "img/icons/24.png",
						'32x32': "img/icons/32.png",
						'48x48': "img/icons/48.png",
						'64x64': "img/icons/64.png",
						'128x128': "img/icons/128.png",
						'256x256': "img/icons/256.png",
						'512x512': "img/icons/512.png"
					},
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
